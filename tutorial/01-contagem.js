SSENA_TUTORIAL.capitulo("contagem", "1. Princípio fundamental da contagem", `
<h3>1. Princípio fundamental da contagem</h3>
<h4>Conceito</h4>
<p>Se uma decisão é feita em etapas independentes, com <em>m₁</em> opções na 1ª etapa, <em>m₂</em> na 2ª, …, <em>mₖ</em> na última, o total de maneiras de tomar a decisão completa é o <strong>produto</strong> das opções.</p>
<h4>Desenvolvimento teórico</h4>
<p>Para cada escolha da 1ª etapa existem <em>m₂</em> continuações; logo há <em>m₁·m₂</em> pares. Repetindo o raciocínio (indução sobre o número de etapas) chega-se ao produto de todas as etapas. É a base de todo o restante: fatorial, arranjo e combinação são casos particulares.</p>
<div class="tut-formula">N = m₁ × m₂ × … × mₖ</div>
<h4>Exemplo</h4>
<p>Escolher a 1ª dezena da Mega-Sena (60 opções), depois a 2ª entre as que sobraram (59), …, até a 6ª (55): 60 × 59 × 58 × 57 × 56 × 55 = 36.045.979.200 sequências <em>ordenadas</em>.</p>
<h4>No SSena</h4>
<p>É o ponto de partida dos cálculos de “Nº de combinações possíveis” e explica por que o número de cartões cresce tão rápido quando você marca mais dezenas.</p>
`);
