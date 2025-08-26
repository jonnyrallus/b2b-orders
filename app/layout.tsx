import "./globals.css";
export const metadata = { title: "B2B Orders", description: "Απλή εφαρμογή για εισαγωγή παραγγελιών B2B" };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (<html lang="el"><body>{children}</body></html>);
}