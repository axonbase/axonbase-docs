import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";

/* Filme do herói (74 s). Só baixa o vídeo quando a pessoa aperta o play. */
const COPY = {
  pt: { play: "Assistir ao filme", label: "Filme de apresentação do AxonBase, com narração em português", captions: "Legendas em português", caption: "FILME / 1 MIN 14 S" },
  en: { play: "Watch the film", label: "AxonBase introduction film, narrated in English", captions: "English captions", caption: "FILM / 1 MIN 14 S" },
};

export default function PromoFilm() {
  const { i18n } = useTranslation();
  const lang = i18n.language.startsWith("pt") ? "pt" : "en";
  return <FilmPlayer key={lang} lang={lang} copy={COPY[lang]} />;
}

function FilmPlayer({ lang, copy }: { lang: "pt" | "en"; copy: (typeof COPY)["pt"] }) {
  const video = useRef<HTMLVideoElement>(null);
  const [started, setStarted] = useState(false);
  const base = `/video/axonbase-${lang}`;
  const play = () => {
    setStarted(true);
    void video.current?.play();
  };
  return (
    <figure className="landing-engine landing-film">
      <div className="film-frame">
        <video ref={video} controls={started} preload="none" playsInline poster={`${base}-poster.jpg`} aria-label={copy.label} onEnded={() => setStarted(false)}>
          <source src={`${base}.mp4`} type="video/mp4" />
          <track kind="captions" src={`${base}.vtt`} srcLang={lang} label={copy.captions} />
        </video>
        {!started && (
          <button type="button" className="film-play" onClick={play} aria-label={copy.play}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5Z" /></svg>
            <span>{copy.play}</span>
          </button>
        )}
      </div>
      <figcaption><span>AXONBASE</span>{copy.caption}</figcaption>
    </figure>
  );
}
