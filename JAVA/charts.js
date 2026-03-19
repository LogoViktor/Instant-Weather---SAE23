document.addEventListener('DOMContentLoaded', () => {
    const chartsWrapper = document.getElementById('weatherCharts');
    const tempCanvas = document.getElementById('tempChart');
    const rainSunCanvas = document.getElementById('rainSunChart');
    if (!chartsWrapper || !tempCanvas || !rainSunCanvas) return;

    let lastPayload = null;
    let rafId = null;

    const setupHiDPI = (canvas) => {
        const ratio = Math.max(1, window.devicePixelRatio || 1);
        const cssWidth = canvas.clientWidth || 600;
        const cssHeight = Math.round(cssWidth * 0.42);
        canvas.width = Math.floor(cssWidth * ratio);
        canvas.height = Math.floor(cssHeight * ratio);
        const ctx = canvas.getContext('2d');
        ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
        return { ctx, w: cssWidth, h: cssHeight };
    };

    const clear = (ctx, w, h) => ctx.clearRect(0, 0, w, h);

    const drawFrame = (ctx, w, h, pad) => {
        ctx.strokeStyle = 'rgba(255,255,255,.18)';
        ctx.lineWidth = 1;
        for (let i = 0; i <= 4; i += 1) {
            const y = pad + ((h - pad * 2) / 4) * i;
            ctx.beginPath();
            ctx.moveTo(pad, y);
            ctx.lineTo(w - pad, y);
            ctx.stroke();
        }
        ctx.strokeStyle = 'rgba(255,255,255,.35)';
        ctx.beginPath();
        ctx.moveTo(pad, h - pad);
        ctx.lineTo(w - pad, h - pad);
        ctx.moveTo(pad, pad);
        ctx.lineTo(pad, h - pad);
        ctx.stroke();
    };

    const drawLegend = (ctx, items, x, y) => {
        let offset = 0;
        items.forEach(({ color, label }) => {
            ctx.fillStyle = color;
            ctx.fillRect(x + offset, y - 8, 10, 10);
            ctx.fillStyle = '#e6f6ff';
            ctx.font = '12px Arial';
            ctx.fillText(label, x + offset + 14, y);
            offset += 90;
        });
    };

    const animate = (drawFn) => {
        if (rafId) cancelAnimationFrame(rafId);
        const start = performance.now();
        const duration = 340;
        const step = (now) => {
            const p = Math.min(1, (now - start) / duration);
            drawFn(p);
            if (p < 1) rafId = requestAnimationFrame(step);
        };
        rafId = requestAnimationFrame(step);
    };

    const drawYAxisScale = (ctx, { w, h, pad, min = 0, max = 100, steps = 4, unit = '', side = 'left', color = '#dff4ff' }) => {
        const range = max - min || 1;
        ctx.save();
        ctx.fillStyle = color;
        ctx.strokeStyle = 'rgba(255,255,255,.35)';
        ctx.font = '11px Arial';
        ctx.textBaseline = 'middle';

        for (let i = 0; i <= steps; i += 1) {
            const ratio = i / steps;
            const y = h - pad - ratio * (h - pad * 2);
            const value = min + ratio * range;
            const label = `${Math.round(value * 10) / 10}${unit}`;

            if (side === 'left') {
                ctx.textAlign = 'right';
                ctx.fillText(label, pad - 8, y);
                ctx.beginPath();
                ctx.moveTo(pad - 4, y);
                ctx.lineTo(pad, y);
                ctx.stroke();
            } else {
                ctx.textAlign = 'left';
                ctx.fillText(label, w - pad + 8, y);
                ctx.beginPath();
                ctx.moveTo(w - pad, y);
                ctx.lineTo(w - pad + 4, y);
                ctx.stroke();
            }
        }

        if (side === 'right') {
            ctx.beginPath();
            ctx.moveTo(w - pad, pad);
            ctx.lineTo(w - pad, h - pad);
            ctx.stroke();
        }

        ctx.restore();
    };

    const drawTempChart = (payload, progress = 1) => {
        const { ctx, w, h } = setupHiDPI(tempCanvas);
        const pad = 28;
        clear(ctx, w, h);
        drawFrame(ctx, w, h, pad);

        const forecast = payload.forecast;
        const labels = payload.labels || [];
        const mins = forecast.map(d => Number(d.tmin));
        const maxs = forecast.map(d => Number(d.tmax));
        const all = [...mins, ...maxs];
        const minV = Math.min(...all) - 1;
        const maxV = Math.max(...all) + 1;
        const stepX = (w - pad * 2) / Math.max(1, forecast.length - 1);
        const y = (v) => h - pad - ((v - minV) / (maxV - minV || 1)) * (h - pad * 2);

        drawYAxisScale(ctx, { w, h, pad, min: minV, max: maxV, steps: 4, unit: '°C', side: 'left' });

        const drawLine = (values, color) => {
            ctx.strokeStyle = color;
            ctx.lineWidth = 2;
            ctx.beginPath();
            values.forEach((v, i) => {
                const px = pad + i * stepX;
                const py = y(v);
                const ix = pad + (px - pad) * progress;
                if (i === 0) ctx.moveTo(ix, py); else ctx.lineTo(ix, py);
            });
            ctx.stroke();
        };

        drawLine(mins, '#7dd3fc');
        drawLine(maxs, '#fca5a5');

        ctx.fillStyle = '#dff4ff';
        ctx.font = '11px Arial';
        labels.forEach((lb, i) => {
            const x = pad + i * stepX - 12;
            ctx.fillText(lb, x, h - 8);
        });

        drawLegend(ctx, [
            { color: '#7dd3fc', label: 'Temp. min' },
            { color: '#fca5a5', label: 'Temp. max' }
        ], pad, 16);
    };

    const drawRainSunChart = (payload, progress = 1) => {
        const { ctx, w, h } = setupHiDPI(rainSunCanvas);
        const pad = 28;
        clear(ctx, w, h);
        drawFrame(ctx, w, h, pad);

        const forecast = payload.forecast;
        const labels = payload.labels || [];
        const rain = forecast.map(d => Number(d.rr10 || 0));
        const sun = forecast.map(d => Number(d.sun_hours || 0));

        const maxRain = Math.max(1, ...rain);
        const maxSun = Math.max(1, ...sun);

        const groupW = (w - pad * 2) / forecast.length;
        const barW = Math.max(8, groupW * 0.28);

        const yRain = (v) => h - pad - (v / maxRain) * (h - pad * 2);
        const ySun = (v) => h - pad - (v / maxSun) * (h - pad * 2);

        drawYAxisScale(ctx, { w, h, pad, min: 0, max: maxRain, steps: 4, unit: ' mm', side: 'left' });
        drawYAxisScale(ctx, { w, h, pad, min: 0, max: maxSun, steps: 4, unit: ' h', side: 'right' });

        forecast.forEach((_, i) => {
            const x = pad + i * groupW + groupW * 0.18;
            const rainY = yRain(rain[i] * progress);
            const sunY = ySun(sun[i] * progress);

            ctx.fillStyle = '#60a5fa';
            ctx.fillRect(x, rainY, barW, h - pad - rainY);

            ctx.fillStyle = '#facc15';
            ctx.fillRect(x + barW + 6, sunY, barW, h - pad - sunY);

            ctx.fillStyle = '#dff4ff';
            ctx.font = '11px Arial';
            ctx.fillText(labels[i] || '', x - 2, h - 8);
        });

        drawLegend(ctx, [
            { color: '#60a5fa', label: 'Pluie' },
            { color: '#facc15', label: 'Soleil' }
        ], pad, 16);
    };

    const render = (payload, animated = true) => {
        if (!payload?.forecast?.length) return;
        chartsWrapper.style.display = 'grid';
        if (animated) {
            animate((p) => {
                drawTempChart(payload, p);
                drawRainSunChart(payload, p);
            });
        } else {
            drawTempChart(payload, 1);
            drawRainSunChart(payload, 1);
        }
    };

    document.addEventListener('weather:data', (e) => {
        lastPayload = e.detail;
        render(lastPayload, true);
    });

    document.addEventListener('weather:reset', () => {
        lastPayload = null;
        chartsWrapper.style.display = 'none';
        const t = setupHiDPI(tempCanvas); clear(t.ctx, t.w, t.h);
        const r = setupHiDPI(rainSunCanvas); clear(r.ctx, r.w, r.h);
    });

    window.addEventListener('resize', () => {
        if (lastPayload) render(lastPayload, false);
    });
});
