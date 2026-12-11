import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Menu, Moon, Sun, X } from "lucide-react";
import { site } from "../../config/site";
import { Button } from "../ui/button";
import { useSmoothScroll } from "../../hooks/useSmoothScroll";
export function Logo() {
  return (
    <span className="brand">
      <svg
        viewBox="0 0 32 32"
        width="29"
        height="29"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M3 27V5h13l13 13v9H3ZM16 5v13h13M3 18h13v9"
          stroke="currentColor"
          strokeWidth="1.7"
        />
      </svg>
      {site.name}
      <span className="brand-period">.</span>
    </span>
  );
}
export function Navbar() {
  const [menu, setMenu] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [dark, setDark] = useState(() => {
    try {
      return localStorage.getItem("projecttrack-theme") === "dark";
    } catch {
      return false;
    }
  });
  const scroll = useSmoothScroll();
  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    try {
      localStorage.setItem("projecttrack-theme", dark ? "dark" : "light");
    } catch {
      /* Storage may be unavailable. */
    }
  }, [dark]);
  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 30);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);
  return (
    <header className={`navbar ${scrolled ? "scrolled" : ""}`}>
      <div className="nav-inner">
        <Link to="/" aria-label="ProjectTrack home">
          <Logo />
        </Link>
        <nav aria-label="Main navigation" className="desktop-nav">
          {site.links.map((link) => (
            <a
              href={link.href}
              key={link.href}
              onClick={(e) => {
                e.preventDefault();
                scroll(link.href);
              }}
            >
              {link.label}
            </a>
          ))}
        </nav>
        <div className="nav-actions">
          <Button
            variant="ghost"
            className="icon-button"
            aria-label={`Switch to ${dark ? "light" : "dark"} theme`}
            onClick={() => setDark(!dark)}
          >
            {dark ? <Sun size={18} /> : <Moon size={18} />}
          </Button>
          <Button
            className="nav-cta"
            onClick={() => scroll("#repository", true)}
          >
            Analyze repository <ArrowUpRight size={15} />
          </Button>
          <Button
            variant="ghost"
            className="menu-button icon-button"
            aria-label={menu ? "Close navigation" : "Open navigation"}
            aria-expanded={menu}
            aria-controls="mobile-nav"
            onClick={() => setMenu(!menu)}
          >
            {menu ? <X /> : <Menu />}
          </Button>
        </div>
      </div>
      {menu && (
        <nav
          id="mobile-nav"
          aria-label="Mobile navigation"
          className="mobile-nav"
        >
          {site.links.map((link) => (
            <a
              key={link.href}
              href={link.href}
              onClick={(e) => {
                e.preventDefault();
                scroll(link.href);
                setMenu(false);
              }}
            >
              {link.label}
            </a>
          ))}
          <button
            onClick={() => {
              scroll("#repository", true);
              setMenu(false);
            }}
          >
            Analyze repository
          </button>
        </nav>
      )}
    </header>
  );
}
