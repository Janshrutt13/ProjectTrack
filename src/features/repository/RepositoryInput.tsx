import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowUpRight, Github } from "lucide-react";
import { Button } from "../../components/ui/button";
import { parseRepository } from "./repositoryValidation";
export function RepositoryInput() {
  const [value, setValue] = useState("");
  const [error, setError] = useState("");
  const navigate = useNavigate();
  return (
    <form
      className="repository-form"
      onSubmit={(e) => {
        e.preventDefault();
        const repo = parseRepository(value);
        if (!repo) {
          setError("Enter a GitHub repository URL or owner/repository.");
          return;
        }
        navigate(`/analyze?repo=${encodeURIComponent(repo)}`);
      }}
      noValidate
    >
      <label className="sr-only" htmlFor="repository">
        GitHub repository URL
      </label>
      <div className={`repository-field ${error ? "invalid" : ""}`}>
        <Github size={21} />
        <input
          id="repository"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            setError("");
          }}
          placeholder="github.com/username/repository"
          aria-invalid={!!error}
          aria-describedby={error ? "repository-error" : "repository-note"}
        />
        <Button type="submit">
          Analyze repository <ArrowUpRight size={18} />
        </Button>
      </div>
      {error && (
        <p id="repository-error" className="error" role="alert">
          {error}
        </p>
      )}
      <p id="repository-note" className="input-note">
        <span className="tiny-lock">◇</span> Public repositories. No signup
        required. <span className="preview-note">Phase 1 · Preview</span>
      </p>
    </form>
  );
}
