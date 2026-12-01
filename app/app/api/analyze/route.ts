import { NextResponse } from 'next/server';

const MARKET_DATA: Record<string, {
  regionName: string;
  soyPriceBRL: number;
  fertilizers: Record<string, { name: string; currentPriceBRL: number; avgSwapSacks: number; driver: string }>;
}> = {
  BA: {
    regionName: 'Oeste da Bahia (MATOPIBA)',
    soyPriceBRL: 126.0,
    fertilizers: {
      NPK: { name: 'NPK 04-14-08', currentPriceBRL: 3350, avgSwapSacks: 31.5, driver: 'Queda no frete marítimo no Porto de Salvador e recuo do fósforo global.' },
      UREIA: { name: 'Ureia Agrícola', currentPriceBRL: 2980, avgSwapSacks: 26.0, driver: 'Estabilidade no gás natural europeu e oferta regular da Rússia/Oriente Médio.' },
      KCL: { name: 'Cloreto de Potássio (KCl)', currentPriceBRL: 2790, avgSwapSacks: 27.5, driver: 'Retomada de embarques de Belarus e forte concorrência com potássio canadense.' },
    },
  },
  MT: {
    regionName: 'Médio-Norte (Sorriso - MT)',
    soyPriceBRL: 118.0,
    fertilizers: {
      NPK: { name: 'NPK 04-14-08', currentPriceBRL: 3490, avgSwapSacks: 33.0, driver: 'Prêmio portuário em Paranaguá compensado pela valorização recente da soja futura.' },
      UREIA: { name: 'Ureia Agrícola', currentPriceBRL: 3120, avgSwapSacks: 28.5, driver: 'Demanda aquecida para segunda safra de milho pressionando prêmios internos.' },
      KCL: { name: 'Cloreto de Potássio (KCl)', currentPriceBRL: 2910, avgSwapSacks: 29.0, driver: 'Oferta global folgada mantendo preços abaixo da média de 3 anos.' },
    },
  },
  PR: {
    regionName: 'Oeste do Paraná (Cascavel - PR)',
    soyPriceBRL: 132.0,
    fertilizers: {
      NPK: { name: 'NPK 04-14-08', currentPriceBRL: 3280, avgSwapSacks: 29.5, driver: 'Proximidade logística com Paranaguá reduzindo custo de internação.' },
      UREIA: { name: 'Ureia Agrícola', currentPriceBRL: 2920, avgSwapSacks: 24.8, driver: 'Câmbio favorável na janela atual favorece travamento parcial.' },
      KCL: { name: 'Cloreto de Potássio (KCl)', currentPriceBRL: 2720, avgSwapSacks: 25.5, driver: 'Estoques elevados nos portos do Sul gerando oportunidades pontuais.' },
    },
  },
};

export async function POST(req: Request) {
  const { region, fertilizer, hectares, doseKgHa } = await req.json();
  const regionData = MARKET_DATA[region] || MARKET_DATA.BA;
  const fertData = regionData.fertilizers[fertilizer] || regionData.fertilizers.NPK;

  const totalTons = (Number(hectares) * Number(doseKgHa)) / 1000;
  const totalCostBRL = totalTons * fertData.currentPriceBRL;
  const currentSwapSacks = fertData.currentPriceBRL / regionData.soyPriceBRL;
  const totalSacksNeeded = totalTons * currentSwapSacks;

  const diffPercent = ((fertData.avgSwapSacks - currentSwapSacks) / fertData.avgSwapSacks) * 100;
  const estimatedSavingsBRL = (fertData.avgSwapSacks - currentSwapSacks) * regionData.soyPriceBRL * totalTons;

  let signal = 'YELLOW';
  let headline = 'Janela Neutra: Considere Trava Parcial (50%)';
  if (diffPercent >= 8) {
    signal = 'GREEN';
    headline = 'Oportunidade Forte: Travar Barter Agora';
  } else if (diffPercent < 0) {
    signal = 'RED';
    headline = 'Relação Desfavorável: Aguardar Recuo';
  }

  let aiAnalysis = `Na praça de ${regionData.regionName}, a relação de troca atual para ${fertData.name} está em ${currentSwapSacks.toFixed(1)} sacas/ton, frente à média histórica de ${fertData.avgSwapSacks.toFixed(1)} sacas/ton (${diffPercent >= 0 ? `economia de ${diffPercent.toFixed(1)}%` : `ágio de ${Math.abs(diffPercent).toFixed(1)}%`}). ${fertData.driver} Para ${hectares} ha (${totalTons.toFixed(1)} t), travar o barter hoje exige ${Math.round(totalSacksNeeded).toLocaleString('pt-BR')} sacas de soja, protegendo sua margem contra alta do dólar.`;

  const apiKey = process.env.GEMINI_API_KEY;
  if (apiKey) {
    try {
      const prompt = `Você é um Agente Financeiro de IA especialista em barter de fertilizantes. Dados: Região ${regionData.regionName}, Insumo ${fertData.name}, Área ${hectares} ha, Relação atual ${currentSwapSacks.toFixed(1)} sc/ton vs média ${fertData.avgSwapSacks} sc/ton. Fator: ${fertData.driver}. Dê uma recomendação financeira direta em 3 frases curtas.`;
      const res = await fetch(`https://googleapis.com{apiKey}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
      });
      if (res.ok) {
        const d = await res.json();
        if (d?.candidates?.?.content?.parts?.?.text) aiAnalysis = d.candidates.content.parts.text;
      }
    } catch {}
  }

  return NextResponse.json({
    regionName: regionData.regionName,
    fertilizerName: fertData.name,
    soyPriceBRL: regionData.soyPriceBRL,
    fertPriceBRL: fertData.currentPriceBRL,
    totalTons: Number(totalTons.toFixed(1)),
    totalCostBRL: Math.round(totalCostBRL),
    currentSwapSacks: Number(currentSwapSacks.toFixed(1)),
    avgSwapSacks: fertData.avgSwapSacks,
    diffPercent: Number(diffPercent.toFixed(1)),
    estimatedSavingsBRL: Math.round(estimatedSavingsBRL),
    totalSacksNeeded: Math.round(totalSacksNeeded),
    signal,
    headline,
    aiAnalysis,
  });
}
