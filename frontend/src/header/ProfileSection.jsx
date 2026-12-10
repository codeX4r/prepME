import { FaUserCircle, FaChevronDown, FaUser, FaCog } from "react-icons/fa";
import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router";

/**
 * ProfileSection
 * The rounded dark "pill" showing the signed-in user's avatar + name.
 * Renamed from ProfileSecction.jsx (typo fix). Optionally opens a small
 * dropdown menu when `menuItems` is provided.
 */
export default function ProfileSection({
  name = "User",
  avatarUrl,
  menuItems = [],
  compactOn = null, // "sm" | "md" | null — hides the name label below that breakpoint
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    function handleClickOutside(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const hasMenu = menuItems.length > 0;

  const nameHiddenClass =
    compactOn === "sm" ? "hidden sm:inline" : compactOn === "md" ? "hidden md:inline" : "";
  const pillPaddingClass =
    compactOn === "sm" ? "pr-1.5 sm:pr-4" : compactOn === "md" ? "pr-1.5 md:pr-4" : "pr-4";

  // Build default menu items with Profile link
  const defaultMenuItems = [
    { label: "View Profile", icon: FaUser, onClick: () => navigate("/profile") },
    { label: "Settings", icon: FaCog, onClick: () => { /* TODO: settings page */ } },
  ];

  const allMenuItems = [...defaultMenuItems, ...menuItems];

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={nameHiddenClass ? `Profile menu for ${name}` : undefined}
        className={`flex items-center gap-2 rounded-full bg-slate-800/70 py-1.5 pl-1.5 ${pillPaddingClass} ring-1 ring-slate-700/60 transition-colors hover:bg-slate-800`}
      >
        {avatarUrl ? (
          <img
            src={avatarUrl}
            alt=""
            className="h-7 w-7 rounded-full object-cover ring-1 ring-blue-500/40"
          />
        ) : (
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-blue-500/15 text-blue-400 ring-1 ring-blue-500/40">
            <FaUserCircle size={20} aria-hidden="true" />
          </span>
        )}
        <span className={`font-mono text-sm text-slate-200 ${nameHiddenClass}`}>{name}</span>
        <FaChevronDown
          size={11}
          className={`text-slate-400 transition-transform ${nameHiddenClass} ${open ? "rotate-180" : ""}`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 z-10 mt-2 w-48 overflow-hidden rounded-lg border border-slate-700/60 bg-slate-900 shadow-lg shadow-black/40 animate-fade-in"
        >
          {allMenuItems.map(({ label, icon: Icon, onClick }) => (
            <button
              key={label}
              role="menuitem"
              onClick={() => {
                setOpen(false);
                onClick?.();
              }}
              className="flex items-center gap-3 w-full px-4 py-2.5 text-left font-mono text-sm text-slate-300 hover:bg-slate-800"
            >
              <Icon size={14} aria-hidden="true" className="text-slate-400" />
              {label}
            </button>
          ))}
        </div>
      )}
      <style>{`
        @keyframes fade-in {
          from { opacity: 0; transform: translateY(-4px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-fade-in { animation: fade-in 0.15s ease-out; }
      `}</style>
    </div>
  );
}
