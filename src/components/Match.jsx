/** A single upright match. The flame is always in the markup and only shown when
    lit, so lighting it is a CSS transition rather than a mount. */
export const Match = ({ lit = false, stick = 260 }) => (
  <svg
    className={lit ? 'mb-match is-lit' : 'mb-match'}
    viewBox={`0 0 60 ${stick + 74}`}
    aria-hidden="true"
    focusable="false"
  >
    <g className="mb-flame">
      <path fill="var(--orange)" d="M30 0C34 18 54 30 52 54C51 72 42 82 30 82C18 82 9 72 8 54C7 40 22 30 30 0Z" />
      <path fill="var(--yellow)" d="M31 26C33 38 44 45 43 60C42 72 37 78 30 78C22 78 17 71 17 60C17 50 28 44 31 26Z" />
      <path fill="#fff" d="M30 50C32 57 37 60 36 67C36 73 33 76 30 76C26 76 23 72 24 66C24 61 29 58 30 50Z" />
    </g>
    <path fill="var(--wood)" d={`M24 74H36V${stick + 74}H24Z`} />
    <path fill="var(--wood-shade)" d={`M32 74H36V${stick + 74}H32Z`} />
    <path className="mb-match-head" d="M30 50C39 50 42 60 42 70C42 82 38 90 30 90C22 90 18 82 18 70C18 60 21 50 30 50Z" />
    <path fill="#fff" opacity=".45" d="M25 58C22 62 22 70 23 75C26 70 27 63 25 58Z" />
  </svg>
);

export default Match;
