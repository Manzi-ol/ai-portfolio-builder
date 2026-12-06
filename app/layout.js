import "./globals.css";

export const metadata = {
  title: "Portfolio Builder",
  description: "Build a polished portfolio from a short form"
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}