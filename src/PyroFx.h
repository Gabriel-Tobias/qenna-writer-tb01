#pragma once

// Piromaníaco na casca do app (20/12/2026): o fogo sai da folha e pega na interface.
//
//  - Faíscas: de vez em quando, umas fagulhas escapam das barras e dos painéis abertos e sobem,
//    apagando no ar. Um vidro por cima da janela, que só repinta o cantinho de cada faísca.
//  - Queimar ao fechar: o painel que fecha (gavetas, menu de referências, Mesa, Lousa) não desliza
//    mais embora: a foto dele pega fogo a partir de baixo, com brasa na beirada, chamas e fagulhas,
//    até sumir. O menu principal queima do mesmo jeito quando se abre um projeto, e a página
//    aparece por trás.
//
// Tudo só com o Piromaníaco em uso, e cada parte tem o seu liga/desliga no Personalizar dele
// ("Faíscas saindo da interface", "As telas pegam fogo ao fechar"). Com as Animações desligadas
// (Configurações › Interface), nada queima.

#include <QList>
#include <QPixmap>
#include <QRect>

#include <functional>

class QWidget;

namespace PyroFx {

// O Piromaníaco está em uso?
bool active();
// As faíscas da interface / a queima ao fechar estão ligadas (tema em uso + Personalizar).
bool sparksOn();
bool burnOn();

// Queima a foto `pm` no retângulo `rect` de `parent` (coordenadas dele). parent nulo = numa
// janela transparente por cima de tudo, com `rect` em coordenadas da tela.
void burn(QWidget* parent, const QPixmap& pm, const QRect& rect);
// Fotografa a janela solta `window` (o menu principal, a Lousa) e queima no lugar dela na tela.
// Não faz nada se a queima estiver desligada. Chamar logo depois de ela sumir.
void burnWindow(QWidget* window);
// Liga a queima no esconder de uma janela solta (a Lousa): quando ela some, queima.
void burnOnHide(QWidget* window);

// As faíscas: um vidro por cima de `mainWindow`. emitters diz, a cada fagulha, de onde ela
// pode sair (só os visíveis e de dentro da janela contam).
void installSparks(QWidget* mainWindow, std::function<QList<QWidget*>()> emitters);

} // namespace PyroFx
