import { site } from "../../config/site";
import { Logo } from "./Navbar";
export function Footer() {
  return (
    <footer className="container footer">
      <div className="footer-top">
        <div>
          <a href="#top">
            <Logo />
          </a>
          <p>Understand what you build.</p>
        </div>
        <nav aria-label="Footer navigation">
          {site.links.map((link) => (
            <a href={link.href} key={link.href}>
              {link.label}
            </a>
          ))}
        </nav>
      </div>
      <div className="footer-bottom">
        <span>
          © {new Date().getFullYear()} {site.name}
        </span>
        <span>
          Built for developers who want to understand what they build.
        </span>
        <span className="mono">THOUGHTFULLY ENGINEERED ↗</span>
      </div>
    </footer>
  );
}
