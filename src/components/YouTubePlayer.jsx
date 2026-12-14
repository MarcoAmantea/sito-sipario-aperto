export default function YouTubePlayer({ video }) {
  return <div className="video-player-shell">
    <div className="video-player-ratio">
      <iframe
        key={video.id}
        src={`https://www.youtube.com/embed/${encodeURIComponent(video.id)}?autoplay=1&rel=0`}
        title={video.title}
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
        allowFullScreen
        className="youtube-player"
      />
    </div>
    <p className="player-caption">Stai guardando il canale di Sipario Aperto.
      <a className="text-link" href={`https://www.youtube.com/watch?v=${encodeURIComponent(video.id)}`} target="_blank" rel="noopener noreferrer">Apri su YouTube ↗</a>
    </p>
  </div>;
}
