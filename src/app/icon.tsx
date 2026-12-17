import { ImageResponse } from 'next/og';

export const size = {
  width: 32,
  height: 32,
};
export const contentType = 'image/png';

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: '#0c0c0d',
          border: '1px solid #2a2a2e',
          color: '#f5f1ea',
          fontFamily: 'sans-serif',
          fontWeight: 900,
          fontSize: 13,
          letterSpacing: '-0.05em',
        }}
      >
        <span>MJC</span>
        <div
          style={{
            width: 18,
            height: 2,
            backgroundColor: '#e8342a',
            marginTop: 1,
          }}
        />
      </div>
    ),
    { ...size }
  );
}
