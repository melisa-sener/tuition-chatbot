import "./globals.css";

export const metadata = {
  title: "Tuition AI Agent",
  description: "Chat → AI Intent → API Gateway → Midterm APIs",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
