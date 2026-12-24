import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, Lock, Snowflake } from 'lucide-react';
import { GATE_IMAGE_URL } from '../media/christmasMedia';

interface PasswordGateProps {
  onUnlock: () => void;
}

const TARGET_PIN = '2512';

export const PasswordGate: React.FC<PasswordGateProps> = ({ onUnlock }) => {
  const [digits, setDigits] = useState<string[]>(['', '', '', '']);
  const [error, setError] = useState<string | null>(null);
  const [shaking, setShaking] = useState(false);
  const [unlocking, setUnlocking] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const getSize = () => {
      const parent = canvas.parentElement;
      const w = parent?.clientWidth || window.innerWidth;
      const h = parent?.clientHeight || window.innerHeight;
      return { w: Math.max(1, w), h: Math.max(1, h) };
    };

    let { w: width, h: height } = getSize();
    const flakes = Array.from({ length: 90 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 1 + Math.random() * 2.2,
      vy: 0.4 + Math.random() * 0.85,
      vx: (Math.random() - 0.5) * 0.35,
      a: 0.22 + Math.random() * 0.5,
    }));

    const resize = () => {
      const prevW = width;
      const prevH = height;
      const next = getSize();
      width = next.w;
      height = next.h;
      canvas.width = width;
      canvas.height = height;

      if (prevW > 0 && prevH > 0) {
        const sx = width / prevW;
        const sy = height / prevH;
        for (let i = 0; i < flakes.length; i++) {
          flakes[i].x = flakes[i].x * sx;
          flakes[i].y = flakes[i].y * sy;
        }
      }
    };
    resize();

    const ro =
      typeof ResizeObserver !== 'undefined' && canvas.parentElement
        ? new ResizeObserver(resize)
        : null;
    if (ro && canvas.parentElement) ro.observe(canvas.parentElement);
    window.addEventListener('resize', resize);

    let raf = 0;
    const draw = () => {
      if (!document.hidden) {
        ctx.clearRect(0, 0, width, height);
        ctx.fillStyle = '#e2e8f0';
        for (let i = 0; i < flakes.length; i++) {
          const f = flakes[i];
          f.y += f.vy;
          f.x += f.vx;
          if (f.y > height) {
            f.y = -4;
            f.x = Math.random() * width;
          }
          if (f.x < 0) f.x += width;
          if (f.x > width) f.x -= width;
          ctx.globalAlpha = f.a;
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }
      raf = requestAnimationFrame(draw);
    };
    draw();

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      ro?.disconnect();
    };
  }, []);

  useEffect(() => {
    inputRefs.current[0]?.focus();
  }, []);

  const verifyCode = (code: string) => {
    if (code === TARGET_PIN) {
      setError(null);
      setUnlocking(true);
      window.setTimeout(() => {
        onUnlock();
      }, 420);
    } else {
      setError('Mật khẩu chưa đúng. Gợi ý: nay là ngày quan trọng nhất bên Giáo á');
      setShaking(true);
      window.setTimeout(() => {
        setShaking(false);
        setDigits(['', '', '', '']);
        inputRefs.current[0]?.focus();
      }, 420);
    }
  };

  const handleDigitChange = (index: number, raw: string) => {
    const clean = raw.replace(/\D/g, '');
    if (!clean) {
      const next = [...digits];
      next[index] = '';
      setDigits(next);
      return;
    }

    if (clean.length >= 4) {
      const sliced = clean.slice(0, 4).split('');
      setDigits(sliced);
      verifyCode(sliced.join(''));
      return;
    }

    const next = [...digits];
    next[index] = clean.slice(-1);
    setDigits(next);
    setError(null);

    if (index < 3) {
      inputRefs.current[index + 1]?.focus();
    }

    const joined = next.join('');
    if (joined.length === 4) {
      verifyCode(joined);
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === 'Enter') {
      const joined = digits.join('');
      if (joined.length === 4) verifyCode(joined);
    }
  };

  const handleKeypadPress = (num: string) => {
    const emptyIdx = digits.findIndex((d) => d === '');
    if (emptyIdx === -1) return;
    handleDigitChange(emptyIdx, num);
  };

  const handleBackspace = () => {
    for (let i = 3; i >= 0; i--) {
      if (digits[i] !== '') {
        const next = [...digits];
        next[i] = '';
        setDigits(next);
        inputRefs.current[i]?.focus();
        break;
      }
    }
  };

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center bg-[#050814] p-3 sm:p-5 transition-opacity duration-500 ${
        unlocking ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <canvas
        ref={canvasRef}
        className="absolute inset-0 h-full w-full pointer-events-none"
      />

      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 45%, rgba(245, 158, 11, 0.12), rgba(16, 185, 129, 0.05) 38%, transparent 72%)',
        }}
      />

      {/* Split 2-column frame: Left = Gate Image, Right = Password Input */}
      <main className="relative z-10 grid w-full max-w-[660px] max-h-[calc(100dvh-1.5rem)] grid-cols-1 md:grid-cols-[260px_1fr] items-stretch overflow-y-auto md:overflow-hidden rounded-2xl border border-white/12 bg-[#0b1124]/95 shadow-2xl">
        {/* Left: Image Panel */}
        <div className="relative flex items-center justify-center bg-[#070d1d] p-3 md:p-2.5">
          {!imgFailed ? (
            <img
              src={GATE_IMAGE_URL}
              alt="Ảnh màn hình khóa Đêm Giáng Sinh"
              decoding="async"
              onError={() => setImgFailed(true)}
              className="block max-h-[36dvh] w-auto max-w-full rounded-xl object-contain md:h-auto md:max-h-[450px] md:w-full"
            />
          ) : (
            <div className="flex h-[200px] md:h-full w-full flex-col items-center justify-center gap-3 rounded-xl bg-gradient-to-b from-[#0b1630] to-[#050814] p-6 text-center">
              <Snowflake className="h-10 w-10 text-amber-300" />
              <span
                className="text-xl text-amber-100"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Mùa Đông An Lành
              </span>
            </div>
          )}
        </div>

        {/* Right: Password Entry Panel */}
        <div className="flex flex-col items-center justify-center p-5 sm:p-7 text-center">
          <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full border border-amber-400/30 bg-amber-500/10 text-amber-300">
            <Snowflake className="h-5 w-5" />
          </div>

          <h1
            className="text-3xl font-semibold tracking-wide text-amber-50"
            style={{ fontFamily: 'var(--font-display)', textWrap: 'balance' }}
          >
            Đêm Giáng Sinh
          </h1>
          <p className="mt-1.5 text-sm text-slate-300 leading-relaxed">
            Nhập mật khẩu 4 chữ số để mở cây thông Noel 3D.
          </p>

          <div
            className={`mt-6 flex items-center justify-center gap-3 ${
              shaking ? 'animate-shake' : ''
            }`}
          >
            {digits.map((digit, idx) => (
              <input
                key={idx}
                ref={(el) => {
                  inputRefs.current[idx] = el;
                }}
                type="text"
                inputMode="numeric"
                maxLength={4}
                value={digit}
                aria-label={`Chữ số thứ ${idx + 1}`}
                onChange={(e) => handleDigitChange(idx, e.target.value)}
                onKeyDown={(e) => handleKeyDown(idx, e)}
                className={`h-13 w-12 rounded-xl border text-center text-xl font-semibold tabular-nums transition-colors focus:outline-none ${
                  error
                    ? 'border-rose-400/70 bg-rose-950/30 text-rose-200'
                    : digit
                      ? 'border-amber-400/70 bg-amber-500/10 text-amber-200'
                      : 'border-white/15 bg-white/5 text-white focus:border-amber-400'
                }`}
                style={{ fontFamily: 'var(--font-mono)' }}
              />
            ))}
          </div>

          {error && (
            <p className="mt-3 text-xs font-medium text-rose-300" role="alert">
              {error}
            </p>
          )}

          <div className="mt-5 grid w-full max-w-[240px] grid-cols-3 gap-2">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => handleKeypadPress(n)}
                className="h-10 rounded-lg border border-white/10 bg-white/5 text-sm font-medium text-slate-200 transition-colors hover:border-amber-400/40 hover:bg-amber-400/10 hover:text-amber-100 active:scale-95"
                style={{ fontFamily: 'var(--font-mono)' }}
              >
                {n}
              </button>
            ))}
            <button
              type="button"
              onClick={handleBackspace}
              className="h-10 rounded-lg border border-white/10 bg-white/5 text-xs font-medium text-slate-300 transition-colors hover:bg-white/10"
            >
              Xóa
            </button>
            <button
              type="button"
              onClick={() => handleKeypadPress('0')}
              className="h-10 rounded-lg border border-white/10 bg-white/5 text-sm font-medium text-slate-200 transition-colors hover:border-amber-400/40 hover:bg-amber-400/10 hover:text-amber-100"
              style={{ fontFamily: 'var(--font-mono)' }}
            >
              0
            </button>
            <button
              type="button"
              onClick={() => {
                const code = digits.join('');
                if (code.length === 4) verifyCode(code);
                else setError('Vui lòng nhập đủ 4 chữ số.');
              }}
              className="flex h-10 items-center justify-center rounded-lg bg-amber-500 text-slate-950 font-semibold transition-colors hover:bg-amber-400"
              aria-label="Mở khóa"
            >
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-5 flex items-center gap-1.5 text-xs text-slate-400">
            <Lock className="h-3.5 w-3.5 shrink-0 text-amber-400/80" />
            <span>Đố biết nay ngày bao nhiêu đấy 🤣🤣</span>
          </div>
        </div>
      </main>
    </div>
  );
};
