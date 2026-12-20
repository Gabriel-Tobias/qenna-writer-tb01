#include "PyroFx.h"

#include "PanelMotion.h"
#include "ScriptTheme.h"
#include "Theme.h"

#include <QApplication>
#include <QElapsedTimer>
#include <QEvent>
#include <QImage>
#include <QLinearGradient>
#include <QPainter>
#include <QPainterPath>
#include <QPointer>
#include <QRadialGradient>
#include <QRandomGenerator>
#include <QRegion>
#include <QScreen>
#include <QTimer>
#include <QWidget>

#include <cmath>
#include <vector>

namespace PyroFx {

namespace {

// ---------------------------------------------------------------- o Personalizar (em cache)
struct Cfg {
    bool valid = false;
    bool active = false, sparks = false, burn = false;
    QString fogo;
};
Cfg& cfg()
{
    static Cfg c;
    static bool hooked = false;
    if (!hooked) {
        hooked = true;
        // relê quando o tema ou o Personalizar mudam
        QObject::connect(Theme::Manager::instance(), &Theme::Manager::themeChanged, qApp, []() { cfg().valid = false; });
        QObject::connect(ScriptTheme::Notifier::instance(), &ScriptTheme::Notifier::settingsChanged, qApp,
                         [](const QString&) { cfg().valid = false; });
    }
    // o tema em si é lido na hora: quem reage ao themeChanged antes deste cache não pega o valor velho
    const bool act = Theme::Manager::instance()->current().id == ScriptTheme::kPyroId;
    if (!c.valid || c.active != act) {
        c.valid = true;
        c.active = act;
        const QString d = ScriptTheme::kPyroDir;
        c.sparks = c.active && ScriptTheme::settingValue(d, QStringLiteral("hudFaiscas")).toBool();
        c.burn = c.active && ScriptTheme::settingValue(d, QStringLiteral("queimarTelas")).toBool();
        c.fogo = c.active ? ScriptTheme::settingValue(d, QStringLiteral("fogo")).toString() : QString();
    }
    return c;
}

// As mesmas cores do fogo.js
struct Pal { QColor core, hot, mid, cool; };
Pal pal()
{
    const QString f = cfg().fogo;
    if (f == QLatin1String("brasa")) return { QColor("#ffe2b0"), QColor("#ff8c2e"), QColor("#e0380f"), QColor("#7d1206") };
    if (f == QLatin1String("azul")) return { QColor("#effcff"), QColor("#8fdcff"), QColor("#2f86ff"), QColor("#1a3aa8") };
    if (f == QLatin1String("verde")) return { QColor("#f4ffdc"), QColor("#a8ff6e"), QColor("#2fd14a"), QColor("#0c7a2a") };
    if (f == QLatin1String("roxo")) return { QColor("#fdeaff"), QColor("#e69aff"), QColor("#9a3dff"), QColor("#4a1599") };
    return { QColor("#fff6cf"), QColor("#ffc23d"), QColor("#ff6a1a"), QColor("#c42a0a") };
}

QColor withA(QColor c, double a)
{
    c.setAlphaF(std::clamp(a, 0.0, 1.0));
    return c;
}

double rnd() { return QRandomGenerator::global()->generateDouble(); }
double R(double a, double b) { return a + rnd() * (b - a); }

// Uma fagulha: sobe, balança, esfria e apaga.
struct Spark {
    QPointF p, v;
    double t = 0, life = 1, r = 1.5, ph = 0;
};

void stepSpark(Spark& s, double dt)
{
    s.t += dt;
    s.v.setX(s.v.x() * std::exp(-dt * 1.2) + std::sin(s.t * 6 + s.ph) * 18 * dt);
    s.v.setY(s.v.y() * std::exp(-dt * 0.6) - 12 * dt);   // o ar quente puxa pra cima
    s.p += s.v * dt;
}

void paintSpark(QPainter& p, const Spark& s, const Pal& c)
{
    const double f = std::clamp(s.t / s.life, 0.0, 1.0);
    const double a = (1 - f) * (0.7 + 0.3 * std::sin(s.t * 31 + s.ph));
    if (a <= 0.02) return;
    const QColor col = f < 0.3 ? c.core : f < 0.65 ? c.hot : c.mid;
    // brilho em volta
    QRadialGradient g(s.p, s.r * 3.5);
    g.setColorAt(0, withA(c.hot, a * 0.35));
    g.setColorAt(1, withA(c.hot, 0));
    p.setPen(Qt::NoPen);
    p.setBrush(g);
    p.drawEllipse(s.p, s.r * 3.5, s.r * 3.5);
    // o rastro
    QPen pen(withA(col, a * 0.55), s.r * 0.9, Qt::SolidLine, Qt::RoundCap);
    p.setPen(pen);
    p.drawLine(s.p, s.p - s.v * 0.035);
    p.setPen(Qt::NoPen);
    p.setBrush(withA(col, a));
    p.drawEllipse(s.p, s.r * (1 - f * 0.4), s.r * (1 - f * 0.4));
}

QRect sparkBounds(const Spark& s)
{
    const double r = s.r * 3.5 + 2;
    QRectF b(s.p.x() - r, s.p.y() - r, r * 2, r * 2);
    b = b.united(QRectF(s.p - s.v * 0.035, QSizeF(1, 1)).adjusted(-r, -r, r, r));
    return b.toAlignedRect();
}

// Uma língua de fogo (a mesma do fogo.js, em C++), base em (x, yb).
void tongue(QPainter& p, double x, double yb, double w, double h, double sway, const Pal& c, double a)
{
    if (h < 1 || a <= 0.02) return;
    QPainterPath path;
    path.moveTo(x - w / 2, yb);
    path.cubicTo(x - w * 0.62, yb - h * 0.42, x + sway * 0.35 - w * 0.2, yb - h * 0.72, x + sway, yb - h);
    path.cubicTo(x + sway * 0.35 + w * 0.26, yb - h * 0.66, x + w * 0.62, yb - h * 0.38, x + w / 2, yb);
    path.closeSubpath();
    QLinearGradient g(0, yb, 0, yb - h);
    g.setColorAt(0, withA(c.hot, a));
    g.setColorAt(0.35, withA(c.mid, a * 0.9));
    g.setColorAt(0.75, withA(c.cool, a * 0.5));
    g.setColorAt(1, withA(c.cool, 0));
    p.setPen(Qt::NoPen);
    p.setBrush(g);
    p.drawPath(path);
    QPainterPath core;
    const double cw = w * 0.45, ch = h * 0.5;
    core.moveTo(x - cw / 2, yb);
    core.cubicTo(x - cw * 0.6, yb - ch * 0.45, x + sway * 0.2, yb - ch * 0.8, x + sway * 0.45, yb - ch);
    core.cubicTo(x + sway * 0.2 + cw * 0.25, yb - ch * 0.7, x + cw * 0.6, yb - ch * 0.4, x + cw / 2, yb);
    core.closeSubpath();
    QLinearGradient g2(0, yb, 0, yb - ch);
    g2.setColorAt(0, withA(c.core, a));
    g2.setColorAt(1, withA(c.hot, 0));
    p.setBrush(g2);
    p.drawPath(core);
}

// ---------------------------------------------------------------- a queima
// A foto do painel numa grade (uma célula a cada m_cell px, ~220 mil células), cada célula com a hora em que
// queima (0..1): ruído (as manchas que o fogo come primeiro) misturado com a distância de onde o
// fogo começou (a borda de baixo e um ou dois pontos). A cada quadro, uma frente: o que já passou
// some, o que está logo à frente escurece (carvão), e a beirada é brasa, com chamas e fagulhas.
class Burner : public QWidget {
public:
    static constexpr int kPadX = 24, kPadTop = 90, kPadBot = 14;

    Burner(QWidget* parent, const QPixmap& pm, const QRect& rect)
        : QWidget(parent, parent ? Qt::WindowFlags() : (Qt::FramelessWindowHint | Qt::Tool | Qt::WindowStaysOnTopHint
                                                        | Qt::NoDropShadowWindowHint | Qt::WindowTransparentForInput))
    {
        setAttribute(Qt::WA_TransparentForMouseEvents);
        setAttribute(Qt::WA_NoSystemBackground);
        // a queima nunca é "a última janela": fechar ela não pode encerrar o app
        setAttribute(Qt::WA_QuitOnClose, false);
        if (!parent) {
            setAttribute(Qt::WA_TranslucentBackground);
            setAttribute(Qt::WA_ShowWithoutActivating);
        }
        setFocusPolicy(Qt::NoFocus);
        m_pal = pal();
        // na resolução lógica: a foto em tela de 200% custava 4x mais por quadro, por um segundo
        m_W = rect.width();
        m_H = rect.height();
        m_src = pm.toImage().scaled(m_W, m_H, Qt::IgnoreAspectRatio, Qt::SmoothTransformation)
                    .convertToFormat(QImage::Format_ARGB32_Premultiplied);
        m_frame = m_src;
        m_target = QRect(kPadX, kPadTop, m_W, m_H);
        setGeometry(rect.adjusted(-kPadX, -kPadTop, kPadX, kPadBot));
        buildField();
        // painel grande queima um pouco mais devagar
        m_dur = std::clamp(900.0 + std::sqrt(double(m_W) * m_H) * 0.55, 950.0, 1700.0);
        m_clock.start();
        m_timer.setInterval(16);
        m_timer.setTimerType(Qt::PreciseTimer);
        QObject::connect(&m_timer, &QTimer::timeout, this, [this]() { tick(); });
        m_timer.start();
        tick();
        show();
        raise();
    }

protected:
    void paintEvent(QPaintEvent*) override
    {
        QPainter p(this);
        p.setRenderHint(QPainter::Antialiasing, true);
        p.setRenderHint(QPainter::SmoothPixmapTransform, true);
        if (!m_done) {
            p.drawImage(m_target, m_frame);
            // a brasa na beirada (a grade esticada vira um fio macio)
            p.drawImage(QRectF(m_target), m_ember, QRectF(0, 0, m_W / m_cell, m_H / m_cell));
        }
        const QPointF o = m_target.topLeft();
        const double now = m_clock.elapsed() / 1000.0;
        for (const QPoint& c : std::as_const(m_flames)) {
            const quint32 h = quint32(c.x() * 73856093u) ^ quint32(c.y() * 19349663u);
            const double ph = (h % 1000) / 159.0;
            const double fh = (14 + (h % 17)) * (0.8 + 0.3 * std::sin(now * 11 + ph));
            tongue(p, o.x() + c.x() * m_cell, o.y() + c.y() * m_cell + 2, 9 + (h % 6), fh, std::sin(now * 8 + ph) * 4, m_pal, 0.9);
        }
        for (const Spark& s : m_sparks) paintSpark(p, s, m_pal);
    }

private:
    void buildField()
    {
        // fina o bastante pra beirada não sair em degraus, sem passar de ~220 mil células por quadro
        m_cell = std::max(2.0, std::sqrt(double(m_W) * m_H / 220000.0));
        m_gw = int(std::ceil(m_W / m_cell)) + 2;
        m_gh = int(std::ceil(m_H / m_cell)) + 2;
        m_T.assign(size_t(m_gw) * m_gh, 0.f);
        // ruído de valor em duas escalas
        auto lattice = [](int n) {
            std::vector<float> v(size_t(n) * n);
            for (float& x : v) x = float(rnd());
            return v;
        };
        const int N1 = 32, N2 = 128;
        const std::vector<float> L1 = lattice(N1), L2 = lattice(N2);
        auto vn = [](const std::vector<float>& L, int n, double x, double y) {
            x = std::fmod(std::fabs(x), n - 1.0);
            y = std::fmod(std::fabs(y), n - 1.0);
            const int i = int(x), j = int(y);
            double fx = x - i, fy = y - j;
            fx = fx * fx * (3 - 2 * fx);
            fy = fy * fy * (3 - 2 * fy);
            auto at = [&](int a, int b) { return L[size_t(std::min(b, n - 1)) * n + std::min(a, n - 1)]; };
            const double top = at(i, j) + (at(i + 1, j) - at(i, j)) * fx;
            const double bot = at(i, j + 1) + (at(i + 1, j + 1) - at(i, j + 1)) * fx;
            return top + (bot - top) * fy;
        };
        // onde o fogo começa: a borda de baixo e um ou dois focos na metade de baixo
        QList<QPointF> spots;
        const int ns = 1 + QRandomGenerator::global()->bounded(2);
        for (int i = 0; i < ns; ++i) spots << QPointF(R(0.1, 0.9) * m_W, R(0.55, 0.95) * m_H);
        const double diag = std::max(1.0, std::hypot(double(m_W), double(m_H)));
        float lo = 1e9f, hi = -1e9f;
        const double ox = R(0, 8), oy = R(0, 8);
        for (int j = 0; j < m_gh; ++j)
            for (int i = 0; i < m_gw; ++i) {
                const double x = i * m_cell, y = j * m_cell;
                const double n = 0.7 * vn(L1, N1, ox + x / 170.0, oy + y / 170.0) + 0.3 * vn(L2, N2, ox + x / 42.0, oy + y / 42.0);
                double d = std::max(0.0, (m_H - y) / std::max(1.0, double(m_H)));
                for (const QPointF& s : spots) d = std::min(d, std::hypot(x - s.x(), y - s.y()) / diag * 1.7);
                // mais distância que ruído: uma frente que sobe recortada, não buracos pela tela toda
                const float t = float(0.7 * d + 0.3 * n);
                m_T[size_t(j) * m_gw + i] = t;
                lo = std::min(lo, t);
                hi = std::max(hi, t);
            }
        const float span = std::max(1e-4f, hi - lo);
        for (float& t : m_T) t = (t - lo) / span;
        m_alpha = QImage(m_gw, m_gh, QImage::Format_ARGB32_Premultiplied);
        m_char = QImage(m_gw, m_gh, QImage::Format_ARGB32_Premultiplied);
        m_ember = QImage(m_gw, m_gh, QImage::Format_ARGB32_Premultiplied);
    }

    void tick()
    {
        const double el = m_clock.elapsed();
        const double dt = std::clamp((el - m_last) / 1000.0, 0.0, 0.05);
        m_last = el;
        const double th = (el / m_dur) * 1.16 - 0.08;   // a frente: o que tem hora menor já queimou
        m_flames.clear();
        if (!m_done) {
            const QColor hot = m_pal.hot, mid = m_pal.mid;
            QList<QPoint> front;
            for (int j = 0; j < m_gh; ++j) {
                auto* pa = reinterpret_cast<QRgb*>(m_alpha.scanLine(j));
                auto* pc = reinterpret_cast<QRgb*>(m_char.scanLine(j));
                auto* pe = reinterpret_cast<QRgb*>(m_ember.scanLine(j));
                for (int i = 0; i < m_gw; ++i) {
                    const double t = m_T[size_t(j) * m_gw + i];
                    const double a = std::clamp((t - th) / 0.012, 0.0, 1.0);          // papel que sobra
                    const double c = t >= th ? std::pow(std::clamp(1 - (t - th) / 0.1, 0.0, 1.0), 1.6) * 0.93 : 0.0;
                    const double e = std::clamp(1 - std::fabs(t - th - 0.006) / 0.02, 0.0, 1.0);
                    pa[i] = qPremultiply(qRgba(255, 255, 255, int(a * 255)));
                    pc[i] = qPremultiply(qRgba(22, 10, 4, int(c * 255)));
                    const QColor ec = e > 0.6 ? hot : mid;
                    pe[i] = qPremultiply(qRgba(ec.red(), ec.green(), ec.blue(), int(e * 235)));
                    if (e > 0.75) {
                        front << QPoint(i, j);
                        const quint32 h = quint32(i * 73856093u) ^ quint32(j * 19349663u);
                        if (h % m_flameMod == 0) m_flames << QPoint(i, j);
                    }
                }
            }
            // a foto com o carvão por cima e o que queimou recortado
            m_frame = m_src;
            QPainter fp(&m_frame);
            fp.setRenderHint(QPainter::SmoothPixmapTransform, true);
            const QRectF src(0, 0, m_W / m_cell, m_H / m_cell);
            fp.setCompositionMode(QPainter::CompositionMode_SourceAtop);
            fp.drawImage(QRectF(m_frame.rect()), m_char, src);
            fp.setCompositionMode(QPainter::CompositionMode_DestinationIn);
            fp.drawImage(QRectF(m_frame.rect()), m_alpha, src);
            fp.end();
            // fagulhas saindo da frente
            for (int k = 0; k < 3 && !front.isEmpty() && m_sparks.size() < 160; ++k) {
                const QPoint c = front.at(QRandomGenerator::global()->bounded(front.size()));
                Spark s;
                s.p = QPointF(m_target.left() + c.x() * m_cell + R(-3, 3), m_target.top() + c.y() * m_cell);
                s.v = QPointF(R(-40, 40), R(-260, -110));
                s.life = R(0.45, 1.1);
                s.r = R(1.1, 2.2);
                s.ph = R(0, 6.28);
                m_sparks.push_back(s);
            }
            // umas chamas por beirada, não um tapete: o passo se ajusta ao tamanho da frente
            m_flameMod = quint32(std::max<qsizetype>(1, front.size() / std::max<qsizetype>(6, qsizetype(std::sqrt(double(m_W) * m_H) / 45))));
            if (th > 1.04) m_done = true;
        }
        for (size_t i = 0; i < m_sparks.size();) {
            stepSpark(m_sparks[i], dt);
            if (m_sparks[i].t >= m_sparks[i].life) m_sparks.erase(m_sparks.begin() + long(i));
            else ++i;
        }
        update();
        if (m_done && m_sparks.empty()) {
            m_timer.stop();
            hide();
            deleteLater();
        }
    }

    Pal m_pal;
    int m_W = 0, m_H = 0, m_gw = 0, m_gh = 0;
    double m_cell = 4;
    quint32 m_flameMod = 40;
    QImage m_src, m_frame, m_alpha, m_char, m_ember;
    std::vector<float> m_T;
    QRect m_target;
    QElapsedTimer m_clock;
    QTimer m_timer;
    double m_dur = 1200, m_last = 0;
    bool m_done = false;
    QList<QPoint> m_flames;
    std::vector<Spark> m_sparks;
};

// ---------------------------------------------------------------- as faíscas da interface
class HudSparks : public QWidget {
public:
    HudSparks(QWidget* win, std::function<QList<QWidget*>()> emitters)
        : QWidget(win), m_win(win), m_emitters(std::move(emitters))
    {
        setAttribute(Qt::WA_TransparentForMouseEvents);
        setAttribute(Qt::WA_NoSystemBackground);
        setFocusPolicy(Qt::NoFocus);
        setGeometry(win->rect());
        hide();
        win->installEventFilter(this);
        m_timer.setInterval(33);
        QObject::connect(&m_timer, &QTimer::timeout, this, [this]() { tick(); });
        auto refresh = [this]() { QTimer::singleShot(0, this, [this]() { sync(); }); };
        QObject::connect(Theme::Manager::instance(), &Theme::Manager::themeChanged, this, refresh);
        QObject::connect(ScriptTheme::Notifier::instance(), &ScriptTheme::Notifier::settingsChanged, this, [refresh](const QString&) { refresh(); });
        m_clock.start();
        sync();
    }

protected:
    bool eventFilter(QObject* o, QEvent* e) override
    {
        if (o == m_win) {
            if (e->type() == QEvent::Resize) setGeometry(m_win->rect());
            else if (e->type() == QEvent::Show || e->type() == QEvent::Hide || e->type() == QEvent::WindowStateChange) sync();
        }
        return false;
    }

    void paintEvent(QPaintEvent*) override
    {
        if (m_sparks.empty()) return;
        QPainter p(this);
        p.setRenderHint(QPainter::Antialiasing, true);
        const Pal c = pal();
        for (const Spark& s : m_sparks) paintSpark(p, s, c);
    }

private:
    void sync()
    {
        const bool on = sparksOn() && m_win->isVisible() && !(m_win->windowState() & Qt::WindowMinimized);
        if (on) {
            if (!isVisible()) show();
            raise();
            if (!m_timer.isActive()) { m_last = m_clock.elapsed(); m_next = m_last + R(150, 500); m_timer.start(); }
        } else {
            m_timer.stop();
            m_sparks.clear();
            hide();
        }
    }

    // um ponto na borda de um painel e pra onde a fagulha sai (pra fora dele, puxada pra cima)
    bool spawnPoint(QPointF* at, QPointF* out)
    {
        QList<QRect> rects;
        double total = 0;
        for (QWidget* w : m_emitters()) {
            if (!w || w->isWindow() || !w->isVisible() || w->width() < 8 || w->height() < 8) continue;
            if (w->window() != m_win) continue;
            const QRect r(w->mapTo(m_win, QPoint(0, 0)), w->size());
            if (!r.intersects(rect())) continue;
            rects << r;
            total += r.width() + r.height();
        }
        if (rects.isEmpty()) return false;
        double pick = rnd() * total;
        QRect r = rects.last();
        for (const QRect& x : std::as_const(rects)) { if (pick < x.width() + x.height()) { r = x; break; } pick -= x.width() + x.height(); }
        // borda de cima e de baixo pesam pela largura, as laterais pela altura
        if (rnd() * (r.width() + r.height()) < r.width()) {
            const bool top = rnd() < 0.6;
            *at = QPointF(r.left() + rnd() * r.width(), top ? r.top() : r.bottom());
            *out = QPointF(R(-20, 20), top ? -1 : 1);
        } else {
            const bool left = rnd() < 0.5;
            *at = QPointF(left ? r.left() : r.right(), r.top() + rnd() * r.height());
            *out = QPointF(left ? -1 : 1, 0);
        }
        return true;
    }

    void tick()
    {
        const qint64 now = m_clock.elapsed();
        const double dt = std::clamp((now - m_last) / 1000.0, 0.0, 0.1);
        m_last = now;
        QRegion dirty;
        for (const Spark& s : m_sparks) dirty += sparkBounds(s);
        if (now >= m_next) {
            // uma fagulha sozinha, muitas vezes um punhadinho
            m_next = now + qint64(R(160, 650));
            QPointF at, out;
            if (spawnPoint(&at, &out)) {
                const int n = rnd() < 0.4 ? 2 + QRandomGenerator::global()->bounded(3) : 1;
                for (int i = 0; i < n && m_sparks.size() < 70; ++i) {
                    Spark s;
                    s.p = at + QPointF(R(-4, 4), R(-2, 2));
                    s.v = QPointF(out.x() * R(15, 45) + R(-15, 15), -R(35, 95) + out.y() * R(0, 25));
                    s.life = R(1.1, 2.4);
                    s.r = R(1.3, 2.4);
                    s.ph = R(0, 6.28);
                    m_sparks.push_back(s);
                }
                // painel aberto depois do vidro passava por cima das fagulhas
                if (parentWidget() && parentWidget()->children().last() != this) raise();
            }
        }
        for (size_t i = 0; i < m_sparks.size();) {
            stepSpark(m_sparks[i], dt);
            if (m_sparks[i].t >= m_sparks[i].life) m_sparks.erase(m_sparks.begin() + long(i));
            else { dirty += sparkBounds(m_sparks[i]); ++i; }
        }
        // só o cantinho de cada fagulha repinta (o editor embaixo não refaz a tela toda)
        if (!dirty.isEmpty()) update(dirty);
    }

    QWidget* m_win;
    std::function<QList<QWidget*>()> m_emitters;
    QTimer m_timer;
    QElapsedTimer m_clock;
    qint64 m_last = 0, m_next = 0;
    std::vector<Spark> m_sparks;
};

// ---------------------------------------------------------------- queimar ao esconder
class HideBurner : public QObject {
public:
    explicit HideBurner(QWidget* w) : QObject(w) { w->installEventFilter(this); }

protected:
    bool eventFilter(QObject* o, QEvent* e) override
    {
        if (e->type() == QEvent::Hide && !e->spontaneous())
            if (auto* w = qobject_cast<QWidget*>(o); w && w->isWindow()) {
                // a janela principal sumindo junto (minimizar, sair) não é "fechar a Lousa"
                QWidget* owner = w->parentWidget() ? w->parentWidget()->window() : nullptr;
                if (!owner || (owner->isVisible() && !(owner->windowState() & Qt::WindowMinimized))) burnWindow(w);
            }
        return false;
    }
};

} // namespace

bool active() { return cfg().active; }
bool sparksOn() { return cfg().sparks; }
bool burnOn() { return cfg().burn && PanelMotion::enabled(); }

void burn(QWidget* parent, const QPixmap& pm, const QRect& rect)
{
    if (pm.isNull() || rect.width() < 4 || rect.height() < 4) return;
    if (parent && !parent->isVisible()) return;
    new Burner(parent, pm, rect);   // se apaga sozinha quando termina
}

void burnWindow(QWidget* window)
{
    if (!window || !burnOn() || QCoreApplication::closingDown()) return;
    if (window->width() < 8 || window->height() < 8) return;
    const QPixmap pm = window->grab();
    burn(nullptr, pm, QRect(window->mapToGlobal(QPoint(0, 0)), window->size()));
}

void burnOnHide(QWidget* window)
{
    if (!window || window->property("pyroBurnOnHide").toBool()) return;
    window->setProperty("pyroBurnOnHide", true);
    new HideBurner(window);
}

void installSparks(QWidget* mainWindow, std::function<QList<QWidget*>()> emitters)
{
    if (!mainWindow || mainWindow->property("pyroSparks").toBool()) return;
    mainWindow->setProperty("pyroSparks", true);
    new HudSparks(mainWindow, std::move(emitters));
}

} // namespace PyroFx
