import { useEffect, useState } from "react";
import { carolsPlaying, setCarols, subscribeCarols } from "../lib/sound";

export function MusicToggle() {
  const [playing, setPlaying] = useState(carolsPlaying);
  useEffect(() => subscribeCarols(setPlaying), []);

  const handleClick = () => {
    void setCarols(!playing);
  };

  return (
    <button
      type="button"
      className="rounded-full border border-gold/50 px-3 py-2 text-sm text-gold"
      aria-pressed={playing}
      aria-label={playing ? "Выключить новогоднюю музыку" : "Включить новогоднюю музыку"}
      title="Jingle Bells собирает браузер, это не чужая запись"
      onClick={handleClick}
    >
      {playing ? "Играет" : "Музыка"}
    </button>
  );
}
