import { useEffect, useRef, useState, useCallback } from "react";
import Box from "@mui/material/Box";
import IconButton from "@mui/material/IconButton";
import RefreshRoundedIcon from "@mui/icons-material/RefreshRounded";

// Self-contained captcha — no API key, no external service. This mirrors your
// Blazor CapchaGen: it generates a short random code, draws it on a <canvas>
// with noise, and tells the parent the expected value via onCodeChange.
// Ambiguous characters (0/O, 1/I/L) are excluded so users don't fail honest attempts.
const CHARS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

function generateCode(length = 5) {
  let code = "";
  for (let i = 0; i < length; i++) {
    code += CHARS[Math.floor(Math.random() * CHARS.length)];
  }
  return code;
}

export default function Captcha({ onCodeChange, width = 150, height = 54 }) {
  const canvasRef = useRef(null);
  const [code, setCode] = useState(() => generateCode());

  const draw = useCallback(
    (text) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const dpr = window.devicePixelRatio || 1;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      const ctx = canvas.getContext("2d");
      ctx.scale(dpr, dpr);

      // background
      ctx.fillStyle = "#eef3fb";
      ctx.fillRect(0, 0, width, height);

      // noise: faint lines
      for (let i = 0; i < 4; i++) {
        ctx.strokeStyle = `rgba(26,115,232,${0.15 + Math.random() * 0.2})`;
        ctx.beginPath();
        ctx.moveTo(Math.random() * width, Math.random() * height);
        ctx.lineTo(Math.random() * width, Math.random() * height);
        ctx.stroke();
      }
      // noise: dots
      for (let i = 0; i < 24; i++) {
        ctx.fillStyle = `rgba(13,58,107,${Math.random() * 0.3})`;
        ctx.beginPath();
        ctx.arc(Math.random() * width, Math.random() * height, 1, 0, Math.PI * 2);
        ctx.fill();
      }

      // characters
      const colors = ["#0d3a6b", "#1558b8", "#1a73e8", "#0a2540"];
      const step = width / (text.length + 1);
      for (let i = 0; i < text.length; i++) {
        ctx.save();
        const x = step * (i + 1);
        const y = height / 2 + (Math.random() * 8 - 4);
        ctx.translate(x, y);
        ctx.rotate(((Math.random() * 30 - 15) * Math.PI) / 180);
        ctx.fillStyle = colors[Math.floor(Math.random() * colors.length)];
        ctx.font = `bold ${22 + Math.floor(Math.random() * 6)}px Roboto, sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(text[i], 0, 0);
        ctx.restore();
      }
    },
    [width, height]
  );

  const refresh = useCallback(() => {
    const next = generateCode();
    setCode(next);
    onCodeChange?.(next);
  }, [onCodeChange]);

  // report the first code to the parent once on mount
  useEffect(() => {
    onCodeChange?.(code);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // redraw whenever the code changes
  useEffect(() => {
    draw(code);
  }, [code, draw]);

  return (
    <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
      <Box
        sx={{
          border: "1px solid",
          borderColor: "divider",
          borderRadius: 2.5,
          overflow: "hidden",
          lineHeight: 0,
          userSelect: "none",
        }}
      >
        <canvas ref={canvasRef} style={{ width, height, display: "block" }} />
      </Box>
      <IconButton onClick={refresh} aria-label="refresh captcha" size="small">
        <RefreshRoundedIcon fontSize="small" />
      </IconButton>
    </Box>
  );
}
