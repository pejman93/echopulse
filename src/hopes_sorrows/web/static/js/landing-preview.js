// Landing preview: a small, interactive version of the emotion landscape
class LandingPreview {
    constructor() {
        this.blobs = [];
        this.particles = [];
        this.time = 0;
        this.p = null;
        this.pointer = null;
        this.hovered = null;
        this.maxBlobs = 14;

        // Same palette as the main visualizer
        this.emotionColors = {
            hope: { primary: '#FFC94A', particles: '#FFE7A8', label: 'Hope' },
            sorrow: { primary: '#8C7FE8', particles: '#D6D1FA', label: 'Sorrow' },
            transformative: { primary: '#FF8A3D', particles: '#FFC9A3', label: 'Growth' },
            ambivalent: { primary: '#E58FA8', particles: '#F6D3DD', label: 'Mixed' },
            reflective_neutral: { primary: '#B5A898', particles: '#E8E1D8', label: 'Reflective' }
        };

        this.setupPreview();
        this.setupLegend();
    }

    setupPreview() {
        const container = document.getElementById('preview-animation');
        if (!container) return;

        const self = this;

        new p5((p) => {
            self.p = p;

            p.setup = () => {
                const canvas = p.createCanvas(container.clientWidth || 400, container.clientHeight || 300);
                canvas.parent('preview-animation');
                p.colorMode(p.RGB, 255, 255, 255, 1);
                p.pixelDensity(Math.min(window.devicePixelRatio || 1, 2));

                const el = canvas.elt;
                el.setAttribute('role', 'img');
                el.setAttribute('aria-label', 'Interactive preview of emotion shapes');
                el.addEventListener('pointermove', (e) => self.setPointer(e));
                el.addEventListener('pointerleave', () => { self.pointer = null; self.hovered = null; });
                el.addEventListener('pointerdown', (e) => {
                    self.setPointer(e);
                    const hit = self.blobAt(self.pointer.x, self.pointer.y);
                    if (hit) {
                        hit.pulse = 1;
                    } else {
                        self.addBlob(self.randomCategory(), self.pointer.x, self.pointer.y);
                    }
                });

                self.createDemoBlobs();
                self.createDemoParticles();
            };

            p.draw = () => self.drawPreview();

            p.windowResized = () => {
                p.resizeCanvas(container.clientWidth || p.width, container.clientHeight || p.height);
            };
        });
    }

    setupLegend() {
        document.querySelectorAll('.preview-legend [data-emotion]').forEach((btn) => {
            btn.addEventListener('click', () => {
                if (!this.p) return;
                const p = this.p;
                this.addBlob(btn.dataset.emotion, p.random(p.width * 0.2, p.width * 0.8), p.random(p.height * 0.25, p.height * 0.75));
            });
        });
    }

    setPointer(e) {
        const rect = e.currentTarget.getBoundingClientRect();
        this.pointer = { x: e.clientX - rect.left, y: e.clientY - rect.top };
    }

    randomCategory() {
        const keys = Object.keys(this.emotionColors);
        return keys[Math.floor(Math.random() * keys.length)];
    }

    makeBlob(category, x, y, size) {
        const p = this.p;
        return {
            position: p.createVector(x, y),
            velocity: p.createVector(p.random(-0.4, 0.4), p.random(-0.4, 0.4)),
            size: size || p.random(18, 32),
            category,
            seed: p.random(1000),
            age: p.random(0, 100),
            grow: 0,
            pulse: 0
        };
    }

    createDemoBlobs() {
        const p = this.p;
        const scale = Math.min(1, p.width / 500);
        for (let i = 0; i < 8; i++) {
            const blob = this.makeBlob(
                this.randomCategory(),
                p.random(40, p.width - 40),
                p.random(40, p.height - 40),
                p.random(18, 32) * Math.max(scale, 0.75)
            );
            blob.grow = 1;
            this.blobs.push(blob);
        }
    }

    addBlob(category, x, y) {
        if (this.blobs.length >= this.maxBlobs) this.blobs.shift();
        const blob = this.makeBlob(category, x, y);
        this.blobs.push(blob);

        // Neighbours make room for the new voice
        for (const other of this.blobs) {
            if (other === blob) continue;
            const away = p5.Vector.sub(other.position, blob.position);
            const d = Math.max(away.mag(), 1);
            if (d < 120) other.velocity.add(away.setMag((120 - d) * 0.012));
        }
    }

    createDemoParticles() {
        const p = this.p;
        for (let i = 0; i < 36; i++) {
            const category = this.randomCategory();
            this.particles.push({
                position: p.createVector(p.random(0, p.width), p.random(0, p.height)),
                velocity: p.createVector(p.random(-0.3, 0.3), p.random(-0.3, 0.3)),
                size: p.random(1, 2.2),
                alpha: p.random(0.15, 0.35),
                color: this.emotionColors[category].particles
            });
        }
    }

    drawPreview() {
        const p = this.p;
        this.time = p.millis() * 0.001;

        p.background(14, 17, 19);

        this.updateParticles();
        this.drawParticles();

        this.updateBlobs();
        this.hovered = this.pointer ? this.blobAt(this.pointer.x, this.pointer.y) : null;
        p.cursor(this.hovered ? p.HAND : p.CROSS);
        this.drawBlobs();
        this.drawLabel();
    }

    updateParticles() {
        const p = this.p;
        for (const particle of this.particles) {
            particle.position.add(particle.velocity);
            if (particle.position.x < 0) particle.position.x = p.width;
            if (particle.position.x > p.width) particle.position.x = 0;
            if (particle.position.y < 0) particle.position.y = p.height;
            if (particle.position.y > p.height) particle.position.y = 0;
        }
    }

    drawParticles() {
        const p = this.p;
        p.noStroke();
        for (const particle of this.particles) {
            const c = p.color(particle.color);
            c.setAlpha(particle.alpha);
            p.fill(c);
            p.circle(particle.position.x, particle.position.y, particle.size);
        }
    }

    updateBlobs() {
        const p = this.p;
        for (const blob of this.blobs) {
            blob.velocity.x += (p.noise(blob.seed, this.time * 0.3) - 0.5) * 0.03;
            blob.velocity.y += (p.noise(blob.seed + 50, this.time * 0.3) - 0.5) * 0.03;

            // Gently step aside from the pointer
            if (this.pointer) {
                const away = p.createVector(blob.position.x - this.pointer.x, blob.position.y - this.pointer.y);
                const d = away.mag();
                const reach = blob.size * 2.6;
                if (d > 0 && d < reach) blob.velocity.add(away.setMag((reach - d) * 0.006));
            }

            blob.velocity.mult(0.985);
            blob.velocity.limit(1.4);
            blob.position.add(blob.velocity);

            // Soft walls keep every shape in view
            const m = blob.size * 1.3;
            if (blob.position.x < m) blob.velocity.x += 0.08;
            if (blob.position.x > p.width - m) blob.velocity.x -= 0.08;
            if (blob.position.y < m) blob.velocity.y += 0.08;
            if (blob.position.y > p.height - m) blob.velocity.y -= 0.08;
            blob.position.x = p.constrain(blob.position.x, blob.size, p.width - blob.size);
            blob.position.y = p.constrain(blob.position.y, blob.size, p.height - blob.size);

            blob.grow = Math.min(1, blob.grow + 0.045);
            blob.pulse = Math.max(0, blob.pulse - 0.035);
            blob.age += 0.02;
        }
    }

    // Ease-out with a small overshoot so new shapes land, not fade in
    easeOutBack(t) {
        const c = 1.4;
        return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2);
    }

    blobRadius(blob) {
        const breathe = 1 + 0.06 * Math.sin(blob.age * 0.8);
        const hover = this.hovered === blob ? 1.08 : 1;
        return blob.size * this.easeOutBack(blob.grow) * breathe * hover * (1 + blob.pulse * 0.25);
    }

    blobAt(x, y) {
        for (let i = this.blobs.length - 1; i >= 0; i--) {
            const b = this.blobs[i];
            const dx = x - b.position.x;
            const dy = y - b.position.y;
            if (dx * dx + dy * dy < Math.pow(b.size * 1.1, 2)) return b;
        }
        return null;
    }

    drawBlobs() {
        const p = this.p;
        for (const blob of this.blobs) {
            const colors = this.emotionColors[blob.category];
            const r = this.blobRadius(blob);

            const fillColor = p.color(colors.primary);
            fillColor.setAlpha(this.hovered === blob ? 0.95 : 0.82);
            const edge = p.color(colors.particles);
            edge.setAlpha(0.9);

            p.push();
            p.fill(fillColor);
            p.stroke(edge);
            p.strokeWeight(1.25);

            // Rounded but uneven outline: a few wide lobes, crisp edge
            const points = 9;
            p.beginShape();
            for (let i = 0; i < points + 3; i++) {
                const a = (i % points) / points * p.TWO_PI;
                const n = p.noise(blob.seed + Math.cos(a) * 0.9, blob.seed + Math.sin(a) * 0.9, this.time * 0.35);
                const rr = r * (0.82 + n * 0.36);
                p.curveVertex(blob.position.x + Math.cos(a) * rr, blob.position.y + Math.sin(a) * rr);
            }
            p.endShape();

            if (blob.pulse > 0) {
                p.noFill();
                edge.setAlpha(blob.pulse * 0.8);
                p.stroke(edge);
                p.strokeWeight(1);
                p.circle(blob.position.x, blob.position.y, r * 2 + (1 - blob.pulse) * 30);
            }
            p.pop();
        }
    }

    drawLabel() {
        const blob = this.hovered;
        if (!blob) return;
        const p = this.p;
        const text = this.emotionColors[blob.category].label;

        p.push();
        p.textFont('Inter, system-ui, sans-serif');
        p.textSize(12);
        p.textStyle(p.NORMAL);
        const w = p.textWidth(text) + 20;
        const h = 24;
        let x = blob.position.x - w / 2;
        let y = blob.position.y - this.blobRadius(blob) - h - 8;
        x = p.constrain(x, 6, p.width - w - 6);
        if (y < 6) y = blob.position.y + this.blobRadius(blob) + 8;

        p.noStroke();
        p.fill(20, 24, 27, 0.95);
        p.rect(x, y, w, h, 8);
        p.stroke(255, 255, 255, 0.18);
        p.noFill();
        p.rect(x + 0.5, y + 0.5, w - 1, h - 1, 8);
        p.noStroke();
        p.fill(255, 255, 255, 0.92);
        p.textAlign(p.CENTER, p.CENTER);
        p.text(text, x + w / 2, y + h / 2 + 0.5);
        p.pop();
    }
}

document.addEventListener('DOMContentLoaded', () => {
    new LandingPreview();
});
