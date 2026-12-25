/** @type {import('tailwindcss').Config} */
// Design tokens of the Figma redesign (see figma-exports/FOUNDATION.md).
// Figma "accent" (greens) = Tailwind `primary`; Figma "primary" (beige) = Tailwind `secondary`.
const BRAND_GRADIENT =
  "linear-gradient(133deg, #4A8266 28%, rgba(77,137,118,0.8) 51%, rgba(49,101,75,0.8) 98%)";

module.exports = {
  content: ["./node_modules/flowbite/**/*.js", "./src/**/*.{html,js,ts}"],
  theme: {
    extend: {
      colors: {
        // legacy aliases (pre-redesign pages)
        main: "#64967D",
        "main-light": "#EFF6F2",
        "main-dark": "#254133",
        // Figma color/accent/*
        primary: {
          50: "#EFF6F2",
          100: "#DEEDE6",
          200: "#BEDACC",
          300: "#9DC8B3",
          400: "#7DB599",
          500: "#709E87",
          600: "#4A8266",
          700: "#37624D",
          800: "#254133",
          900: "#12211A",
          950: "#09100D",
        },
        // Figma color/primary/* (beige)
        secondary: {
          50: "#F8F6ED",
          100: "#F0EDDB",
          200: "#E2DBB6",
          300: "#D3C992",
          400: "#C4B76E",
          500: "#CFC589",
          600: "#91843B",
          700: "#6D632C",
          800: "#49421D",
          900: "#24210F",
          950: "#121107",
        },
        // semantic tokens (color page / dashboard tokens + recurring values in the frames)
        page: "#F8F6ED", // color page/bg/surface
        card: "#F0EDDB", // color page/bg/card
        paper: "#FFFEFA", // kit section / form cards
        ink: {
          DEFAULT: "#254133", // text/paragraph, title 2
          soft: "#37624D", // text/title1, subtitle
          deep: "#1E3F20", // auth headings
          dash: "#1E3327", // dashboard text
        },
        muted: {
          DEFAULT: "#8A8878", // small captions in cards & dialogs
          2: "#6F726C",
          3: "#777B74",
        },
        line: {
          DEFAULT: "#DCE8DF", // control borders in tabs / dropdowns
          soft: "#DEEDE6",
          card: "#E4E7DA",
          input: "#BEDACC",
          auth: "#DEDDD7",
        },
        danger: { DEFAULT: "#A7554E", soft: "#F9E8E2", text: "#A44A45", alert: "#E53935" },
        success: { DEFAULT: "#336B51", soft: "#E2F2E9", text: "#3E7658", dot: "#6CAE45" },
        warning: { DEFAULT: "#91843B", soft: "#F3EAD2" },
        star: "#E1AA43",
      },
      fontFamily: {
        tajawal: ["Tajawal", "sans-serif"],
        roboto: ["Roboto", "Tajawal", "sans-serif"],
        almarai: ["Almarai", "Tajawal", "sans-serif"],
      },
      // Named after the Figma text styles. Usage: class="text-h2", "text-paragraph2" ...
      fontSize: {
        h1: ["64px", { lineHeight: "1.2", fontWeight: "700" }], // header1
        h2: ["48px", { lineHeight: "1.2", fontWeight: "700" }],
        h3: ["40px", { lineHeight: "1.2", fontWeight: "700" }],
        h4: ["36px", { lineHeight: "1.2", fontWeight: "700" }],
        h5: ["32px", { lineHeight: "1.5", fontWeight: "700" }],
        "section-title": ["34px", { lineHeight: "51px", fontWeight: "700" }],
        numbers: ["32px", { lineHeight: "1.2", fontWeight: "800" }],
        subtitle: ["24px", { lineHeight: "1.2", fontWeight: "500" }],
        subtitle3: ["20px", { lineHeight: "32px", fontWeight: "700" }],
        nav: ["20px", { lineHeight: "30px", fontWeight: "700" }],
        btn: ["20px", { lineHeight: "24px", fontWeight: "700" }],
        paragraph: ["20px", { lineHeight: "1.5", fontWeight: "500" }],
        paragraph2: ["16px", { lineHeight: "24px", fontWeight: "500" }],
        label: ["16px", { lineHeight: "24px", fontWeight: "700" }],
        "card-label": ["16px", { lineHeight: "1.2", fontWeight: "500" }],
        notes: ["15px", { lineHeight: "1.2", fontWeight: "500" }],
        // small UI sizes that recur in the organizer / modal frames
        "field-label": ["12.8px", { lineHeight: "19px", fontWeight: "700" }],
        field: ["13.44px", { lineHeight: "20px", fontWeight: "400" }],
        caption: ["11px", { lineHeight: "16px", fontWeight: "400" }],
        tiny: ["10px", { lineHeight: "15px", fontWeight: "400" }],
      },
      spacing: {
        // legacy
        s: "20px",
        md: "60px",
        l: "100px",
        // Figma spacing scale: 4/8/16/24/32/36/40/48/56/80 are Tailwind 1/2/4/6/8/9/10/12/14/20.
        25: "100px",
        30: "120px",
        content: "1240px",
      },
      maxWidth: {
        content: "1240px", // content width at 1440 (100px side padding)
      },
      borderRadius: {
        // 8/12/16/24 are rounded-lg/xl/2xl/3xl
        10: "10px",
        20: "20px",
        30: "30px",
        38: "38px",
        "4xl": "32px",
        "5xl": "40px",
        "6xl": "48px",
        pill: "100px",
      },
      boxShadow: {
        custom: "var(--box-shadow)", // legacy
        card: "0 4px 4px rgba(55,98,77,0.3)", // meetup card (home)
        stat: "0 4px 4px rgba(55,98,77,0.73), inset 0 4px 4px rgba(55,98,77,0.3)", // profile stats card
        gathering: "inset 0 3px 3px rgba(55,98,77,0.08), 0 10px 24px rgba(55,98,77,0.14)",
        past: "0 12px 28px rgba(37,65,51,0.16)",
        "org-card": "0 8px 24px rgba(70,97,80,0.06)",
        badge: "0 4px 12px rgba(37,65,51,0.15)",
        tab: "0 4px 12px rgba(37,65,51,0.16)",
        panel: "0 7px 22px rgba(37,65,51,0.06)",
        dropdown: "0 12px 32px rgba(37,65,51,0.14)",
        dialog: "0 30px 80px rgba(30,45,35,0.25)",
        modal: "0 24px 64px rgba(55,98,77,0.24)",
        auth: "0 12px 32px -4px rgba(0,0,0,0.12)",
        "btn-auth": "0 9px 20px rgba(45,90,39,0.17)",
        dash: "0 4px 20px rgba(55,98,77,0.07)",
        hero: "0 4px 12px rgba(37,65,51,0.08)",
      },
      backgroundImage: {
        brand: BRAND_GRADIENT, // footer, active nav underline, gradient text
        "brand-soft": "linear-gradient(133deg, rgba(74,130,102,0.4) 20%, rgba(138,191,175,0.32) 60%)", // secondary btn hover/pressed
        "secondary-border": "linear-gradient(270deg, #37624D 0%, #9DC8B3 33%, #37624D 100%)",
        "auth-btn": "linear-gradient(135deg, #37624D 0%, #264D3A 100%)",
        "profile-hero": "linear-gradient(90deg, rgba(125,181,153,0.4) 26%, rgba(239,246,242,0.4) 50%, rgba(239,246,242,0.4) 99%)",
        "dash-nav-active": "linear-gradient(135deg, #254133 0%, #4A8266 100%)",
        "dash-bg": "linear-gradient(135deg, #F2EEDF 0%, #E8F2EC 55%, #EDF5F0 100%)",
        "line-start": "linear-gradient(90deg, rgba(74,130,102,0) 0%, #4A8266 100%)",
        "line-end": "linear-gradient(90deg, #4A8266 0%, rgba(74,130,102,0) 100%)",
        // legacy
        "green-gradient": "linear-gradient(to right, #4A8266, #8ABFAF)",
        gradient: "linear-gradient(to right, #EFF6F2, #DEede6)",
        "glow-gradient": "linear-gradient(to right, #37624D 0%, #9DC8B3 33%, #37624D 100%)",
        "active-gradient":
          "linear-gradient(133.39deg, rgba(74, 130, 102, 0.4) 19.51%, rgba(138, 191, 175, 0.32) 58.45%)",
      },
      keyframes: {
        shimmer: { "100%": { transform: "translateX(-100%)" } },
        "dialog-in": {
          from: { opacity: "0", transform: "translateY(12px) scale(0.98)" },
          to: { opacity: "1", transform: "none" },
        },
        "fade-in": { from: { opacity: "0" }, to: { opacity: "1" } },
      },
      animation: {
        shimmer: "shimmer 1.4s infinite",
        "dialog-in": "dialog-in 180ms ease-out",
        "fade-in": "fade-in 150ms ease-out",
      },
    },
  },
  plugins: [require("flowbite/plugin")],
};
