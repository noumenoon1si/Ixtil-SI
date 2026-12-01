export const metadata = {
  title: 'AgroHedge AI - Inteligência de Barter de Fertilizantes',
  description: 'Agente financeiro de IA para compra e proteção de margem em fertilizantes',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body style={{ margin: 0, backgroundColor: '#020617', color: '#f8fafc', fontFamily: 'system-ui, sans-serif' }}>
        {children}
      </body>
    </html>
  );
}
