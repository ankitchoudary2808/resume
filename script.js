/* ═══════════════════════════════════════════════
   ANKIT CHOUDHARY — PORTFOLIO SCRIPT
   WebGL Background + GSAP Animations + Interactions
   ═══════════════════════════════════════════════ */

(function () {
  'use strict';

  /* ── Wait for DOM ── */
  document.addEventListener('DOMContentLoaded', init);

  function init() {
    initWebGLBackground();
    initCustomCursor();
    initNavigation();
    initGSAPAnimations();
  }

  /* ═══════════ WEBGL BACKGROUND ═══════════ */
  function initWebGLBackground() {
    const canvas = document.getElementById('bg-canvas');
    if (!canvas || typeof THREE === 'undefined') return;

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    // Organic noise shader - flowing, dark, subtle
    const vertexShader = `
      void main() {
        gl_Position = vec4(position, 1.0);
      }
    `;

    const fragmentShader = `
      precision highp float;
      uniform float uTime;
      uniform vec2 uResolution;
      uniform vec2 uMouse;

      // Simplex noise functions
      vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
      vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
      vec4 permute(vec4 x) { return mod289(((x*34.0)+1.0)*x); }
      vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }

      float snoise(vec3 v) {
        const vec2 C = vec2(1.0/6.0, 1.0/3.0);
        const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);

        vec3 i = floor(v + dot(v, C.yyy));
        vec3 x0 = v - i + dot(i, C.xxx);

        vec3 g = step(x0.yzx, x0.xyz);
        vec3 l = 1.0 - g;
        vec3 i1 = min(g.xyz, l.zxy);
        vec3 i2 = max(g.xyz, l.zxy);

        vec3 x1 = x0 - i1 + C.xxx;
        vec3 x2 = x0 - i2 + C.yyy;
        vec3 x3 = x0 - D.yyy;

        i = mod289(i);
        vec4 p = permute(permute(permute(
                 i.z + vec4(0.0, i1.z, i2.z, 1.0))
               + i.y + vec4(0.0, i1.y, i2.y, 1.0))
               + i.x + vec4(0.0, i1.x, i2.x, 1.0));

        float n_ = 0.142857142857;
        vec3 ns = n_ * D.wyz - D.xzx;

        vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
        vec4 x_ = floor(j * ns.z);
        vec4 y_ = floor(j - 7.0 * x_);

        vec4 x = x_ *ns.x + ns.yyyy;
        vec4 y = y_ *ns.x + ns.yyyy;
        vec4 h = 1.0 - abs(x) - abs(y);

        vec4 b0 = vec4(x.xy, y.xy);
        vec4 b1 = vec4(x.zw, y.zw);

        vec4 s0 = floor(b0)*2.0 + 1.0;
        vec4 s1 = floor(b1)*2.0 + 1.0;
        vec4 sh = -step(h, vec4(0.0));

        vec4 a0 = b0.xzyw + s0.xzyw*sh.xxyy;
        vec4 a1 = b1.xzyw + s1.xzyw*sh.zzww;

        vec3 p0 = vec3(a0.xy, h.x);
        vec3 p1 = vec3(a0.zw, h.y);
        vec3 p2 = vec3(a1.xy, h.z);
        vec3 p3 = vec3(a1.zw, h.w);

        vec4 norm = taylorInvSqrt(vec4(dot(p0,p0), dot(p1,p1), dot(p2,p2), dot(p3,p3)));
        p0 *= norm.x;
        p1 *= norm.y;
        p2 *= norm.z;
        p3 *= norm.w;

        vec4 m = max(0.6 - vec4(dot(x0,x0), dot(x1,x1), dot(x2,x2), dot(x3,x3)), 0.0);
        m = m * m;
        return 42.0 * dot(m*m, vec4(dot(p0,x0), dot(p1,x1), dot(p2,x2), dot(p3,x3)));
      }

      // Fractal brownian motion
      float fbm(vec3 p) {
        float value = 0.0;
        float amplitude = 0.5;
        float frequency = 1.0;
        for (int i = 0; i < 5; i++) {
          value += amplitude * snoise(p * frequency);
          amplitude *= 0.5;
          frequency *= 2.0;
        }
        return value;
      }

      void main() {
        vec2 uv = gl_FragCoord.xy / uResolution;
        vec2 p = (gl_FragCoord.xy * 2.0 - uResolution) / min(uResolution.x, uResolution.y);

        // Mouse influence (subtle)
        vec2 mouse = uMouse * 0.15;

        float t = uTime * 0.08;

        // Layer 1: Large flowing shapes
        float n1 = fbm(vec3(p * 0.8 + mouse, t));

        // Layer 2: Medium detail
        float n2 = fbm(vec3(p * 1.5 - mouse * 0.5, t * 1.3 + 10.0));

        // Layer 3: Fine grain
        float n3 = snoise(vec3(p * 3.0, t * 0.5 + 20.0));

        // Combine layers
        float noise = n1 * 0.6 + n2 * 0.3 + n3 * 0.1;

        // Color palette - dark with subtle warm tones
        vec3 col1 = vec3(0.04, 0.04, 0.04);   // Near black
        vec3 col2 = vec3(0.07, 0.06, 0.04);   // Dark warm
        vec3 col3 = vec3(0.10, 0.08, 0.05);   // Warm accent
        vec3 col4 = vec3(0.05, 0.05, 0.06);   // Cool dark

        float t1 = noise * 0.5 + 0.5;
        vec3 color = mix(col1, col2, smoothstep(0.3, 0.6, t1));
        color = mix(color, col3, smoothstep(0.5, 0.8, t1) * 0.5);
        color = mix(color, col4, smoothstep(0.2, 0.5, 1.0 - t1) * 0.3);

        // Subtle vignette
        float vigDist = length(p * 0.5);
        float vignette = 1.0 - smoothstep(0.5, 1.8, vigDist);
        color *= mix(0.6, 1.0, vignette);

        // Very subtle gold shimmer on peaks
        float shimmer = smoothstep(0.65, 0.85, t1);
        color += vec3(0.12, 0.09, 0.02) * shimmer * 0.15;

        gl_FragColor = vec4(color, 1.0);
      }
    `;

    const uniforms = {
      uTime: { value: 0 },
      uResolution: { value: new THREE.Vector2(window.innerWidth, window.innerHeight) },
      uMouse: { value: new THREE.Vector2(0, 0) }
    };

    const geometry = new THREE.PlaneGeometry(2, 2);
    const material = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms
    });

    const mesh = new THREE.Mesh(geometry, material);
    scene.add(mesh);

    // Mouse tracking for shader
    let targetMouse = { x: 0, y: 0 };
    let currentMouse = { x: 0, y: 0 };

    document.addEventListener('mousemove', (e) => {
      targetMouse.x = (e.clientX / window.innerWidth) * 2 - 1;
      targetMouse.y = -(e.clientY / window.innerHeight) * 2 + 1;
    });

    // Animation loop
    let time = 0;
    function animate() {
      requestAnimationFrame(animate);
      time += 0.016;
      uniforms.uTime.value = time;

      currentMouse.x += (targetMouse.x - currentMouse.x) * 0.02;
      currentMouse.y += (targetMouse.y - currentMouse.y) * 0.02;
      uniforms.uMouse.value.set(currentMouse.x, currentMouse.y);

      renderer.render(scene, camera);
    }
    animate();

    // Resize handler
    window.addEventListener('resize', () => {
      renderer.setSize(window.innerWidth, window.innerHeight);
      uniforms.uResolution.value.set(window.innerWidth, window.innerHeight);
    });
  }

  /* ═══════════ CUSTOM CURSOR ═══════════ */
  function initCustomCursor() {
    const cursor = document.getElementById('cursor');
    const follower = document.getElementById('cursor-follower');
    if (!cursor || !follower) return;

    // Check for touch devices
    if ('ontouchstart' in window || navigator.maxTouchPoints > 0) return;

    let mouseX = 0, mouseY = 0;
    let cursorX = 0, cursorY = 0;
    let followerX = 0, followerY = 0;

    document.addEventListener('mousemove', (e) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
    });

    // Hover detection
    const hoverElements = 'a, button, .project-card-inner, .skill-item, .exp-card';

    document.addEventListener('mouseover', (e) => {
      if (e.target.closest(hoverElements)) {
        document.body.classList.add('cursor-hover');
      }
    });

    document.addEventListener('mouseout', (e) => {
      if (e.target.closest(hoverElements)) {
        document.body.classList.remove('cursor-hover');
      }
    });

    function animateCursor() {
      cursorX += (mouseX - cursorX) * 0.2;
      cursorY += (mouseY - cursorY) * 0.2;
      followerX += (mouseX - followerX) * 0.08;
      followerY += (mouseY - followerY) * 0.08;

      cursor.style.left = cursorX + 'px';
      cursor.style.top = cursorY + 'px';
      follower.style.left = followerX + 'px';
      follower.style.top = followerY + 'px';

      requestAnimationFrame(animateCursor);
    }
    animateCursor();
  }

  /* ═══════════ NAVIGATION ═══════════ */
  function initNavigation() {
    const toggle = document.getElementById('nav-toggle');
    const mobileMenu = document.getElementById('mobile-menu');
    const mobileLinks = document.querySelectorAll('.mobile-link');
    const navLinks = document.querySelectorAll('.nav-link');

    // Mobile toggle
    if (toggle && mobileMenu) {
      toggle.addEventListener('click', () => {
        toggle.classList.toggle('active');
        mobileMenu.classList.toggle('active');
        document.body.style.overflow = mobileMenu.classList.contains('active') ? 'hidden' : '';
      });

      mobileLinks.forEach(link => {
        link.addEventListener('click', () => {
          toggle.classList.remove('active');
          mobileMenu.classList.remove('active');
          document.body.style.overflow = '';
        });
      });
    }

    // Active section tracking
    const sections = document.querySelectorAll('.section');
    const observerOptions = { threshold: 0.3, rootMargin: '-100px 0px' };

    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const id = entry.target.id;
          navLinks.forEach(link => {
            link.classList.toggle('active', link.dataset.section === id);
          });
        }
      });
    }, observerOptions);

    sections.forEach(section => observer.observe(section));
  }

  /* ═══════════ GSAP ANIMATIONS ═══════════ */
  function initGSAPAnimations() {
    if (typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined') return;

    gsap.registerPlugin(ScrollTrigger);

    // ── Hero Entrance ──
    const heroTl = gsap.timeline({ delay: 0.5 });

    heroTl
      .to('.hero-text', {
        y: 0,
        duration: 1.2,
        stagger: 0.15,
        ease: 'expo.out'
      })
      .to('.hero-subtitle', {
        y: 0,
        opacity: 1,
        duration: 0.8,
        ease: 'power3.out'
      }, '-=0.6')
      .to('.hero-scroll', {
        opacity: 1,
        duration: 0.6,
        ease: 'power2.out'
      }, '-=0.3')
      .to('.nav', {
        opacity: 1,
        y: 0,
        duration: 0.6,
        ease: 'power2.out'
      }, '-=0.4');

    // ── Section Labels ──
    gsap.utils.toArray('.section-label').forEach(label => {
      gsap.to(label, {
        scrollTrigger: {
          trigger: label,
          start: 'top 85%',
          toggleActions: 'play none none none'
        },
        opacity: 1,
        y: 0,
        duration: 0.7,
        ease: 'power3.out'
      });
    });

    // ── About Text Reveal ──
    gsap.utils.toArray('.about-line').forEach((line, i) => {
      gsap.to(line, {
        scrollTrigger: {
          trigger: line,
          start: 'top 85%',
          toggleActions: 'play none none none'
        },
        opacity: 1,
        y: 0,
        duration: 0.7,
        delay: i * 0.08,
        ease: 'power3.out'
      });
    });

    // ── About Detail Items ──
    gsap.utils.toArray('.about-detail-item').forEach((item, i) => {
      gsap.to(item, {
        scrollTrigger: {
          trigger: item,
          start: 'top 90%',
          toggleActions: 'play none none none'
        },
        opacity: 1,
        x: 0,
        duration: 0.6,
        delay: i * 0.1,
        ease: 'power3.out'
      });
    });

    // ── Experience Cards ──
    gsap.utils.toArray('.exp-card').forEach((card, i) => {
      gsap.to(card, {
        scrollTrigger: {
          trigger: card,
          start: 'top 85%',
          toggleActions: 'play none none none'
        },
        opacity: 1,
        y: 0,
        duration: 0.8,
        delay: i * 0.15,
        ease: 'power3.out'
      });
    });

    // ── Project Cards ──
    gsap.utils.toArray('.project-card').forEach((card, i) => {
      gsap.to(card, {
        scrollTrigger: {
          trigger: card,
          start: 'top 85%',
          toggleActions: 'play none none none'
        },
        opacity: 1,
        y: 0,
        duration: 0.8,
        delay: i * 0.12,
        ease: 'power3.out'
      });
    });

    // ── Skills Groups ──
    gsap.utils.toArray('.skills-group').forEach((group, i) => {
      gsap.to(group, {
        scrollTrigger: {
          trigger: group,
          start: 'top 85%',
          toggleActions: 'play none none none'
        },
        opacity: 1,
        y: 0,
        duration: 0.7,
        delay: i * 0.12,
        ease: 'power3.out'
      });
    });

    // ── Contact Section ──
    gsap.utils.toArray('.contact .reveal-text').forEach((line, i) => {
      gsap.to(line, {
        scrollTrigger: {
          trigger: line,
          start: 'top 88%',
          toggleActions: 'play none none none'
        },
        opacity: 1,
        y: 0,
        duration: 0.7,
        delay: i * 0.1,
        ease: 'power3.out'
      });
    });

    gsap.utils.toArray('.contact-link').forEach((link, i) => {
      gsap.to(link, {
        scrollTrigger: {
          trigger: link,
          start: 'top 90%',
          toggleActions: 'play none none none'
        },
        opacity: 1,
        x: 0,
        duration: 0.7,
        delay: i * 0.12,
        ease: 'power3.out'
      });
    });

    // ── Parallax effect on hero ──
    gsap.to('.hero-content', {
      scrollTrigger: {
        trigger: '.hero',
        start: 'top top',
        end: 'bottom top',
        scrub: true
      },
      y: 150,
      opacity: 0.2,
      ease: 'none'
    });
  }

})();
