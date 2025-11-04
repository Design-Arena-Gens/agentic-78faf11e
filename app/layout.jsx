export const metadata = {
  title: "YouTube AutoMachine",
  description: "Upload, generate metadata and publish to YouTube",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" href="/favicon.ico" />
      </head>
      <body>
        <link rel="stylesheet" href="/globals.css" />
        <div className="container">
          <header className="header">
            <div className="brand">AutoMachine for YouTube</div>
            <nav className="nav">
              <a href="/">Home</a>
              <a href="/dashboard">Dashboard</a>
            </nav>
          </header>
        </div>
        <main className="container">{children}</main>
        <footer className="footer">Built for creators ?</footer>
      </body>
    </html>
  );
}
