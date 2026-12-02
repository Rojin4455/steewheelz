const FLAKES = [
  [5, 12, 2], [13, 30, 3], [25, 15, 2], [36, 7, 2],
  [43, 38, 3], [49, 20, 2], [54, 55, 2], [58, 9, 3],
  [63, 30, 2], [68, 4, 2], [72, 64, 3], [77, 48, 2],
  [83, 12, 3], [88, 35, 2], [92, 73, 2], [97, 22, 3],
]

const SNOW_FLAKES = [
  ...FLAKES,
  [9, 62, 3], [19, 44, 2], [31, 72, 3], [46, 59, 2],
  [66, 49, 3], [79, 17, 2], [94, 39, 3],
]

/* Christmas-eve extras: [kind, x%, size px, duration s, delay s, drift px, spin deg] */
const FESTIVE = [
  ['flake', 4, 20, 19, 2, 30, 180], ['star', 11, 14, 23, 9, -26, 220], ['bauble', 17, 15, 21, 15, 22, 40],
  ['flake', 23, 15, 17, 6, -20, -160], ['holly', 29, 18, 24, 12, 28, 120], ['flake', 35, 24, 22, 1, 18, 200],
  ['star', 41, 11, 18, 14, -18, -240], ['flake', 47, 16, 20, 8, -24, 170], ['bauble', 53, 13, 25, 3, 20, -50],
  ['flake', 58, 21, 18, 11, 26, -190], ['star', 64, 15, 22, 5, -30, 260], ['holly', 70, 16, 20, 17, -22, -110],
  ['flake', 75, 18, 23, 4, 22, 150], ['bauble', 81, 16, 19, 10, -16, 50], ['flake', 86, 14, 21, 16, -28, -170],
  ['star', 91, 13, 17, 7, 24, 230], ['flake', 96, 22, 24, 13, -20, 190], ['holly', 8, 14, 26, 20, 18, 100],
]

function Shape({ kind }) {
  switch (kind) {
    case 'star':
      return (
        <svg viewBox="0 0 24 24">
          <path d="M12 1.8l2.9 6.4 7 .8-5.2 4.7 1.5 6.9L12 17.1l-6.2 3.5 1.5-6.9L2.1 9l7-.8z" fill="#f5c542" stroke="#b07a1a" strokeWidth="1.2" strokeLinejoin="round" />
        </svg>
      )
    case 'bauble':
      return (
        <svg viewBox="0 0 24 24">
          <rect x="9.5" y="2" width="5" height="3.5" rx="1" fill="#d9a63c" />
          <circle cx="12" cy="14" r="8.5" fill="#c8323f" stroke="#8d1f2a" strokeWidth="1" />
          <ellipse cx="9" cy="11" rx="2.4" ry="1.6" fill="#fff" opacity=".55" transform="rotate(-30 9 11)" />
        </svg>
      )
    case 'holly':
      return (
        <svg viewBox="0 0 24 24">
          <path d="M12 12C9 4 3 5 2 8c2 0 3 1 2.5 2.5C6 10 7 11.5 6 13c2.5-1.5 4.5-1 6-1z" fill="#2f7a4a" stroke="#1d5532" strokeWidth=".8" strokeLinejoin="round" />
          <path d="M12 12c3-8 9-7 10-4-2 0-3 1-2.5 2.5-1.5-.5-2.5 1-1.5 2.5-2.5-1.5-4.5-1-6-1z" fill="#2f7a4a" stroke="#1d5532" strokeWidth=".8" strokeLinejoin="round" />
          <circle cx="10.5" cy="14.5" r="2.4" fill="#d1313d" />
          <circle cx="13.8" cy="14.8" r="2.4" fill="#d1313d" />
          <circle cx="12.2" cy="17.4" r="2.4" fill="#b8222e" />
        </svg>
      )
    default:
      return (
        <svg viewBox="0 0 24 24">
          <g stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" fill="none">
            <path d="M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7" />
            <path d="M12 5.5l-2.4-2M12 5.5l2.4-2M12 18.5l-2.4 2M12 18.5l2.4 2M6 8.6l-3.2.6M6 8.6l-1-3M18 15.4l3.2-.6M18 15.4l1 3M6 15.4l-1 3M6 15.4l-3.2-.6M18 8.6l1-3M18 8.6l3.2.6" />
          </g>
        </svg>
      )
  }
}

export default function WinterLight({ drift = false, snow = false, hidden = false }) {
  return (
    <div
      className={`winter-light${snow ? ' winter-light--snow' : drift ? ' winter-light--drift' : ''}`}
      hidden={hidden}
      aria-hidden="true"
    >
      {(snow ? SNOW_FLAKES : FLAKES).map(([x, y, size], index) => (
        <i
          key={x}
          style={{
            left: `${x}%`,
            '--flake-size': `${size}px`,
            ...(snow ? {
              '--fall-duration': `${15 + index % 5 * 3}s`,
              '--fall-delay': `-${y / 4 + 1}s`,
              '--flake-drift': `${index % 2 ? -24 : 18}px`,
              '--flake-opacity': size === 2 ? 0.44 : 0.76,
            } : { top: `${y}%` }),
          }}
        />
      ))}
      {snow &&
        FESTIVE.map(([kind, x, size, duration, delay, driftPx, spin], index) => (
          <b
            key={`${kind}-${index}`}
            className={`winter-fx winter-fx--${kind}`}
            style={{
              left: `${x}%`,
              '--fx-size': `${size}px`,
              '--fall-duration': `${duration}s`,
              '--fall-delay': `-${delay}s`,
              '--flake-drift': `${driftPx}px`,
              '--fx-spin': `${spin}deg`,
            }}
          >
            <span>
              <Shape kind={kind} />
            </span>
          </b>
        ))}
    </div>
  )
}
