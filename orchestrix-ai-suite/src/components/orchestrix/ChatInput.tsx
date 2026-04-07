import { useState } from "react";
import { Send, Sparkles } from "lucide-react";

interface ChatInputProps {
  onSubmit: (query: string) => void;
  isLoading: boolean;
}

const ChatInput = ({ onSubmit, isLoading }: ChatInputProps) => {
  const [query, setQuery] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim() && !isLoading) {
      onSubmit(query.trim());
      setQuery("");
    }
  };

  return (
    <form onSubmit={handleSubmit} className="relative">
      <div className="glass-card p-1 glow-cyan transition-shadow duration-300 focus-within:shadow-[0_0_30px_hsl(185_72%_48%/0.3)]">
        <div className="flex items-center gap-3 px-4 py-2">
          <Sparkles className="h-5 w-5 text-primary shrink-0" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ask Orchestrix to research anything..."
            className="flex-1 bg-transparent text-foreground placeholder:text-muted-foreground outline-none text-sm font-light"
            disabled={isLoading}
            aria-label="Research query input"
          />
          <button
            type="submit"
            disabled={!query.trim() || isLoading}
            className="flex items-center justify-center h-9 w-9 rounded-md bg-primary text-primary-foreground transition-all duration-200 hover:scale-105 disabled:opacity-30 disabled:hover:scale-100"
            aria-label="Submit query"
          >
            <Send className="h-4 w-4" />
          </button>
        </div>
      </div>
    </form>
  );
};

export default ChatInput;
