/**
 * Client half of the skin studio.
 *
 * Registers nothing model-facing. It owns a settings page where the user picks
 * one of the bundled palettes or uploads a picture, and applies the choice
 * through the theme service:
 *
 *   - alias-token overrides via `ctx.theme.overrideTokens` (one layer, replaced
 *     in place), supplying a light AND a dark value for every token so the
 *     skin follows the user's Appearance choice instead of pinning it;
 *   - one package stylesheet for the picture backdrop.
 *
 * The choice is kept in this browser's localStorage. The plugin never calls
 * `theme.setTheme`, never writes Host configuration, and never touches profile
 * files, so turning it off restores the previous look on its own.
 */
window.__ModuleLoader__.load({
  id: '@local/skin-studio',
  factory(require) {
    const React = require('react');
    const h = React.createElement;

    const SOURCE = '@local/skin-studio';
    const NS = 'skin-studio';
    const STORAGE_KEY = 'dsh.skin-studio.v1';
    const MAX_UPLOAD_BYTES = 25 * 1024 * 1024;

    /* ------------------------------------------------------------------ */
    /* Locale                                                              */
    /* ------------------------------------------------------------------ */

    const DICT = {
      zh: {
        title: '皮肤',
        description: '整套换掉底色、面板、浮层、边框、强调色和文字。每套皮肤都带浅色和深色两版，跟着「外观」里的明暗走；也可以上传一张图片做背景。',
        builtin: '内置皮肤',
        customTitle: '自定义图片',
        default: '默认',
        defaultNote: '不换颜色，明暗照旧',
        custom: '自定义背景',
        customNote: '跟随明暗',
        adaptive: '浅色 / 深色',
        dropTitle: '选择图片，或把图片拖到这里',
        dropHint: '常见图片格式，最大 25MB；长边压到 1680px、高 1050px 以内，只保存在这台浏览器。',
        change: '更换图片',
        useImage: '使用这张图片',
        remove: '移除图片',
        veil: '背景浓度',
        veilHint: '0% 完全透明（图片原样），100% 完全遮住；越高越容易读字',
        tint: '主题色',
        tintNone: '不染色',
        tintCustom: '自定义主题色',
        tintBlue: '蓝色',
        tintTeal: '青色',
        tintGreen: '绿色',
        tintViolet: '紫色',
        tintRose: '玫红',
        tintAmber: '琥珀',
        tintSlate: '灰蓝',
        sideWallpaper: '侧栏壁纸',
        sideWallpaperPick: '选择侧栏图片',
        sideWallpaperChange: '更换',
        sideWallpaperRemove: '移除',
        sideWallpaperHint: '单独给左侧栏一张图；浓度可单独调，不设则沿用主背景。',
        sideVeil: '侧栏浓度',
        surfaceTitle: '界面表面壁纸',
        surfacePanel: '点选元素',
        surfaceComposer: '输入框',
        surfaceOpacity: '透明度',
        surfaceBubble: '气泡',
        surfaceCard: '消息卡片',
        surfaceDialog: '设置弹窗',
        surfacePick: '选择',
        surfaceRepick: '重新点选',
        surfaceUnset: '未设置',
        surfaceHint: '「输入框」「设置弹窗」会自动定位；「气泡」「消息卡片」点一下就换图；只有「点选元素」需要再点界面上的目标。每张图都能单独调透明度和重新取景。',
        surfacePicking: '现在请点击界面上的目标区域…',
        surfaceReframe: '重新取景',
        adjustTitle: '拖动图片选择显示位置',
        adjustZoom: '缩放',
        adjustOk: '应用',
        adjustCancel: '取消',
        motion: '动效',
        motionOn: '动效开',
        motionOff: '动效关',
        parallaxOn: '视差：开',
        parallaxOff: '视差：关',
        motionCount: '鱼数量',
        motionGlow: '亮度',
        motionSchoolCount: '鱼群数量',
        motionSchoolInterval: '鱼群间隔',
        motionHint: '发光的鱼只在两侧空白游，颜色跟着你的主题色；觉得碍眼就关掉。系统开启「减少动态效果」时会静止。',
        active: '使用中',
        working: '处理中…',
        saved: '已应用并保存。',
        quota: '图片太大，没能保存；这次仍然已应用。',
        failed: '这张图片读不出来，换一张试试。',
        tooLarge: '图片超过 25MB，换一张小的试试。',
        note: '皮肤只改颜色，不改你的明暗偏好：切到浅色或深色时，皮肤会换成对应那一版。移除插件或选回「默认」即恢复原样。',
        skinPaper: '宣纸',
        skinNeon: '霓虹',
        skinGraphite: '石墨',
        skinCeladon: '青瓷',
      },
      en: {
        title: 'Skins',
        description: 'Repaints the base surface, panels, overlays, borders, accent, and text. Every skin ships a light and a dark variant that follow your Appearance choice; you can also upload a picture as the backdrop.',
        builtin: 'Bundled skins',
        customTitle: 'Custom picture',
        default: 'Default',
        defaultNote: 'Keeps the current colors',
        custom: 'Custom backdrop',
        customNote: 'Follows light and dark',
        adaptive: 'Light / dark',
        dropTitle: 'Choose a picture, or drop one here',
        dropHint: 'Common image formats, up to 25 MB; the long edge is capped at 1680 by 1050 px, stored in this browser only.',
        change: 'Change picture',
        useImage: 'Use this picture',
        remove: 'Remove picture',
        veil: 'Backdrop strength',
        veilHint: '0% shows the picture untouched, 100% hides it; higher keeps text readable',
        tint: 'Accent',
        tintNone: 'No tint',
        tintCustom: 'Custom accent color',
        tintBlue: 'Blue',
        tintTeal: 'Teal',
        tintGreen: 'Green',
        tintViolet: 'Violet',
        tintRose: 'Rose',
        tintAmber: 'Amber',
        tintSlate: 'Slate',
        sideWallpaper: 'Sidebar wallpaper',
        sideWallpaperPick: 'Choose sidebar picture',
        sideWallpaperChange: 'Change',
        sideWallpaperRemove: 'Remove',
        sideWallpaperHint: 'A separate picture for the left column, with its own strength; leave it empty to reuse the main backdrop.',
        sideVeil: 'Sidebar strength',
        surfaceTitle: 'Surface wallpapers',
        surfacePanel: 'Picked element',
        surfaceComposer: 'Input box',
        surfaceOpacity: 'Opacity',
        surfaceBubble: 'Bubble',
        surfaceCard: 'Message card',
        surfaceDialog: 'Settings dialog',
        surfacePick: 'Choose',
        surfaceRepick: 'Pick again',
        surfaceUnset: 'Not set',
        surfaceHint: 'The input box and the settings dialog are located automatically; the bubble and message card swap their picture on one click; only "Picked element" asks you to click a target. Every picture has its own opacity and reframe.',
        surfacePicking: 'Click the target area on the page now…',
        surfaceReframe: 'Reframe',
        adjustTitle: 'Drag the picture to choose what shows',
        adjustZoom: 'Zoom',
        adjustOk: 'Apply',
        adjustCancel: 'Cancel',
        motion: 'Motion',
        motionOn: 'Motion on',
        motionOff: 'Motion off',
        parallaxOn: 'Parallax on',
        parallaxOff: 'Parallax off',
        motionCount: 'Fish',
        motionGlow: 'Glow',
        motionSchoolCount: 'School size',
        motionSchoolInterval: 'School interval',
        motionHint: 'Glowing fish keep to the side gutters in your accent color; turn them off if they distract you. They freeze when the system asks for reduced motion.',
        active: 'In use',
        working: 'Processing…',
        saved: 'Applied and saved.',
        quota: 'The picture is too large to save; it is still applied for now.',
        failed: 'This picture could not be read. Try another one.',
        tooLarge: 'That picture is over 25 MB. Try a smaller one.',
        note: 'A skin only changes colors; it never changes your Appearance choice. Switching to light or dark picks the matching variant. Removing the plugin, or going back to Default, restores the original look.',
        skinPaper: 'Rice paper',
        skinNeon: 'Neon',
        skinGraphite: 'Graphite',
        skinCeladon: 'Celadon',
      },
    };

    function preferredLang() {
      const raw = typeof navigator !== 'undefined' && navigator.language ? navigator.language : 'en';
      return String(raw).toLowerCase().indexOf('zh') === 0 ? 'zh' : 'en';
    }

    function makeTranslator(ctx) {
      const locale = ctx.get('locale');
      if (locale && typeof locale.register === 'function') {
        try {
          ctx.effect(() => {
            const disposers = [];
            for (const id of Object.keys(DICT)) {
              try {
                const dispose = locale.register(NS, id, DICT[id]);
                if (typeof dispose === 'function') disposers.push(dispose);
              } catch (error) {
                console.error('[skin-studio] locale registration failed', error);
              }
            }
            return () => {
              for (const dispose of disposers) {
                try {
                  dispose();
                } catch (error) {
                  /* the namespace is already gone */
                }
              }
            };
          }, 'skin-studio locale');
        } catch (error) {
          console.error('[skin-studio] locale effect failed', error);
        }
      }

      let bound = null;
      if (locale && typeof locale.bind === 'function') {
        try {
          bound = locale.bind(NS);
        } catch (error) {
          bound = null;
        }
      }

      return function t(key) {
        if (bound) {
          try {
            const value = bound(key);
            if (typeof value === 'string' && value.length > 0 && value !== key) return value;
          } catch (error) {
            /* fall through to the bundled dictionary */
          }
        }
        const dict = DICT[preferredLang()] || DICT.en;
        return dict[key] || DICT.en[key] || key;
      };
    }

    /* ------------------------------------------------------------------ */
    /* Palettes                                                            */
    /* ------------------------------------------------------------------ */

    const TOKEN_BY_KEY = {
      bgBase: '--dsw-alias-bg-base',
      layer1: '--dsw-alias-bg-layer-1',
      layer2: '--dsw-alias-bg-layer-2',
      overlay: '--dsw-alias-bg-overlay',
      menu: '--dsw-specific-menu',
      cardFill: '--dsw-alias-card-fill',
      cardFillHover: '--dsw-alias-card-fill-hover',
      border1: '--dsw-alias-border-l1',
      border2: '--dsw-alias-border-l2',
      brand: '--dsw-alias-brand-primary',
      label1: '--dsw-alias-label-primary',
      label2: '--dsw-alias-label-secondary',
      error: '--dsw-alias-state-error-primary',
      idle: '--dsw-alias-state-idle-primary',
      success: '--dsw-alias-state-success-primary',
      warn: '--dsw-alias-state-warn-primary',
      sidebar: '--dsw-specific-sidebar-fill',
      inputMajor: '--dsw-specific-input-major',
      bubble: '--dsw-specific-bubble',
      bubbleHighlight: '--dsw-specific-bubble-highlight',
    };

    const PRESETS = [
      {
        id: 'paper',
        nameKey: 'skinPaper',
        light: {
          bgBase: '#F6F0E2',
          layer1: '#FFFBF2',
          layer2: '#F0E7D5',
          overlay: '#FFFDF7',
          menu: '#FFFBF2',
          cardFill: '#FFFBF2',
          cardFillHover: '#F0E7D5',
          border1: '#DDD0B6',
          border2: '#C4B393',
          brand: '#9A4A1B',
          label1: '#33291D',
          label2: '#786653',
          idle: '#8C7A62',
          success: '#3C7A52',
          warn: '#A96A16',
          error: '#AE3A34',
          sidebar: '#F1EADB',
        },
        dark: {
          bgBase: '#1C1813',
          layer1: '#252019',
          layer2: '#2E2820',
          overlay: '#272119',
          menu: '#252019',
          cardFill: '#252019',
          cardFillHover: '#2E2820',
          border1: '#3D3529',
          border2: '#554936',
          brand: '#E08C4E',
          label1: '#F1E6D4',
          label2: '#B5A78D',
          idle: '#8A7C63',
          success: '#6FBF8A',
          warn: '#DFA44C',
          error: '#E0706A',
          sidebar: '#211C16',
        },
      },
      {
        id: 'neon',
        nameKey: 'skinNeon',
        light: {
          bgBase: '#F3F7FD',
          layer1: '#FBFDFF',
          layer2: '#E9F1FA',
          overlay: '#F8FBFF',
          menu: '#FBFDFF',
          cardFill: '#FBFDFF',
          cardFillHover: '#E9F1FA',
          border1: '#D2DFEE',
          border2: '#B4C8DF',
          brand: '#0A6E92',
          label1: '#101820',
          label2: '#4E6373',
          idle: '#7C8E9C',
          success: '#1D7A57',
          warn: '#9A6712',
          error: '#B0354B',
          sidebar: '#EDF3FA',
        },
        dark: {
          bgBase: '#07080D',
          layer1: '#0D0F17',
          layer2: '#131726',
          overlay: '#0F121C',
          menu: '#0D0F17',
          cardFill: '#0E1119',
          cardFillHover: '#151A28',
          border1: '#1D2334',
          border2: '#2C3852',
          brand: '#56E1FF',
          label1: '#E9F4FF',
          label2: '#94A5C2',
          idle: '#5A6880',
          success: '#3DE0A0',
          warn: '#FFC24D',
          error: '#FF6B87',
          sidebar: '#0A0C13',
        },
      },
      {
        id: 'graphite',
        nameKey: 'skinGraphite',
        light: {
          bgBase: '#F2F2F4',
          layer1: '#FBFBFC',
          layer2: '#E8E8EC',
          overlay: '#F8F8FA',
          menu: '#FBFBFC',
          cardFill: '#F7F7F9',
          cardFillHover: '#EDEDF1',
          border1: '#DBDBE1',
          border2: '#C3C3CB',
          brand: '#2B2B33',
          label1: '#16161A',
          label2: '#5E5E68',
          idle: '#86868F',
          success: '#2F7D54',
          warn: '#93670F',
          error: '#B3261E',
          sidebar: '#ECECEF',
        },
        dark: {
          bgBase: '#121214',
          layer1: '#1A1A1D',
          layer2: '#222227',
          overlay: '#1C1C20',
          menu: '#1A1A1D',
          cardFill: '#191A1D',
          cardFillHover: '#242429',
          border1: '#303036',
          border2: '#44444C',
          brand: '#C8C8D2',
          label1: '#F3F3F6',
          label2: '#A2A2AD',
          idle: '#6E6E7A',
          success: '#5BC98C',
          warn: '#E3B45C',
          error: '#F07A70',
          sidebar: '#17171A',
        },
      },
      {
        id: 'celadon',
        nameKey: 'skinCeladon',
        light: {
          bgBase: '#EFF4F1',
          layer1: '#F9FCFA',
          layer2: '#E4EDE8',
          overlay: '#FBFDFC',
          menu: '#F9FCFA',
          cardFill: '#F7FBF9',
          cardFillHover: '#E7F0EB',
          border1: '#CFDCD5',
          border2: '#B4C6BD',
          brand: '#2E6E63',
          label1: '#1F2B27',
          label2: '#556A62',
          idle: '#7B8F86',
          success: '#2F7D5F',
          warn: '#8F6518',
          error: '#A83B36',
          sidebar: '#E9F0EC',
        },
        dark: {
          bgBase: '#0F1614',
          layer1: '#161F1C',
          layer2: '#1D2825',
          overlay: '#17201D',
          menu: '#161F1C',
          cardFill: '#151E1B',
          cardFillHover: '#1F2A26',
          border1: '#2A3834',
          border2: '#3C4F49',
          brand: '#6FC3B1',
          label1: '#E6F1EC',
          label2: '#9DB3AB',
          idle: '#6E847C',
          success: '#5FC79F',
          warn: '#D8B061',
          error: '#E0796F',
          sidebar: '#121A18',
        },
      },
    ];

    /** Glass palette over an arbitrary picture; used for both schemes. */
    const VEIL_MIN = 0;
    const VEIL_MAX = 1;

    const TINTS = [
      { nameKey: 'tintBlue', color: '#2F6FD0' },
      { nameKey: 'tintTeal', color: '#0E7C86' },
      { nameKey: 'tintGreen', color: '#2F7D4F' },
      { nameKey: 'tintViolet', color: '#7A5AD6' },
      { nameKey: 'tintRose', color: '#C2477A' },
      { nameKey: 'tintAmber', color: '#B7791F' },
      { nameKey: 'tintSlate', color: '#55677D' },
    ];

    function hexToRgb(hex) {
      const match = /^#?([0-9a-fA-F]{6})$/.exec(String(hex || ''));
      if (!match) return null;
      const value = parseInt(match[1], 16);
      return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
    }

    function rgbToHex(rgb) {
      const part = (value) => ('0' + Math.max(0, Math.min(255, Math.round(value))).toString(16)).slice(-2);
      return '#' + part(rgb[0]) + part(rgb[1]) + part(rgb[2]);
    }

    function mixRgb(from, to, ratio) {
      const t = Math.max(0, Math.min(1, ratio));
      return [
        Math.round(from[0] + (to[0] - from[0]) * t),
        Math.round(from[1] + (to[1] - from[1]) * t),
        Math.round(from[2] + (to[2] - from[2]) * t),
      ];
    }

    function rgbaRgb(rgb, alpha) {
      return 'rgba(' + rgb[0] + ', ' + rgb[1] + ', ' + rgb[2] + ', ' + alpha + ')';
    }

    function scrimRgb(tint, scheme) {
      const target = hexToRgb(tint);
      const base = scheme === 'dark' ? [9, 11, 16] : [250, 250, 252];
      return target ? mixRgb(base, target, scheme === 'dark' ? 0.16 : 0.1) : base;
    }

    function imagePalette(scheme, tint) {
      // Panels, menus, and dialogs stay opaque; only the canvas and the sidebar
      // are see-through, so a popover never shows the picture. The tint shifts
      // every neutral surface, the popover and input fills, and the user bubble.
      const hint = hexToRgb(tint);
      const isLight = scheme === 'light';
      const base = isLight ? [255, 255, 255] : [20, 23, 31];
      const surface = (ratio, alpha) => rgbaRgb(hint ? mixRgb(base, hint, ratio) : base, alpha);
      const bubbleBase = isLight ? [233, 240, 252] : [38, 46, 60];
      const bubble = hint ? mixRgb(bubbleBase, hint, isLight ? 0.2 : 0.3) : bubbleBase;
      const bubbleHighlight = hint ? mixRgb(bubble, hint, isLight ? 0.28 : 0.24) : bubbleBase;

      if (isLight) {
        return {
          bgBase: 'transparent',
          layer1: surface(0.035, 0.97),
          layer2: surface(0.045, 0.99),
          overlay: surface(0.045, 0.99),
          menu: surface(0.04, 0.99),
          cardFill: surface(0.03, 0.97),
          cardFillHover: surface(0.06, 0.97),
          bubble: rgbaRgb(bubble, 1),
          bubbleHighlight: rgbaRgb(bubbleHighlight, 1),
          inputMajor: surface(0.035, 1),
          border1: hint ? rgbaRgb(mixRgb([18, 24, 34], hint, 0.25), 0.16) : 'rgba(18, 24, 34, 0.12)',
          border2: hint ? rgbaRgb(mixRgb([18, 24, 34], hint, 0.3), 0.26) : 'rgba(18, 24, 34, 0.22)',
          brand: hint ? rgbToHex(hint) : '#2A5FBF',
          label1: '#0C0F14',
          label2: '#333C4B',
          idle: '#6B7688',
          success: '#1F7549',
          warn: '#8C5A0C',
          error: '#A32B25',
          sidebar: surface(0.12, 0.32),
        };
      }
      return {
        bgBase: 'transparent',
        layer1: surface(0.05, 0.96),
        layer2: surface(0.06, 0.99),
        overlay: surface(0.06, 0.99),
        menu: surface(0.05, 0.99),
        cardFill: surface(0.05, 0.96),
        cardFillHover: surface(0.08, 0.96),
        bubble: rgbaRgb(bubble, 1),
        bubbleHighlight: rgbaRgb(bubbleHighlight, 1),
        inputMajor: surface(0.06, 1),
        border1: hint ? rgbaRgb(mixRgb([255, 255, 255], hint, 0.3), 0.18) : 'rgba(255, 255, 255, 0.14)',
        border2: hint ? rgbaRgb(mixRgb([255, 255, 255], hint, 0.4), 0.3) : 'rgba(255, 255, 255, 0.24)',
        brand: hint ? rgbToHex(mixRgb(hint, [255, 255, 255], 0.35)) : '#79B8FF',
        label1: '#FFFFFF',
        label2: '#D8E0EC',
        idle: '#8A96A8',
        success: '#5BD69B',
        warn: '#F2B75C',
        error: '#F07A7A',
        sidebar: surface(0.2, 0.36),
      };
    }

    function tokenOverrides(light, dark) {
      const out = {};
      for (const key of Object.keys(TOKEN_BY_KEY)) {
        // The bundled presets only carry the core surface set; an input field
        // falls back to their layer-1 fill instead of staying stock white.
        const lightValue = light[key] || (key === 'inputMajor' ? light.layer1 : undefined);
        const darkValue = dark[key] || (key === 'inputMajor' ? dark.layer1 : undefined);
        if (typeof lightValue !== 'string' || typeof darkValue !== 'string') continue;
        out[TOKEN_BY_KEY[key]] = { light: lightValue, dark: darkValue };
      }
      return out;
    }

    function backdropCss(imageUrl, veil, tint) {
      if (!imageUrl) return '';
      const requested = typeof veil === 'number' ? veil : 0.55;
      // 0 shows the picture untouched, 100 hides it behind the scrim.
      const scrim = Math.max(0, Math.min(1, requested));
      const light = rgbaRgb(scrimRgb(tint, 'light'), scrim);
      const dark = rgbaRgb(scrimRgb(tint, 'dark'), scrim);
      const layers = (scrim) =>
        'linear-gradient(' + scrim + ', ' + scrim + '), url("' + imageUrl + '")';
      return [
        'html { background-color: #0F1116; }',
        '.dsss-wallpaper {',
        '  position: fixed;',
        '  inset: 0;',
        '  z-index: -1;',
        '  pointer-events: none;',
        '  background-image: ' + layers(light) + ';',
        '  background-size: cover, cover;',
        '  background-position: center center, center center;',
        '  background-repeat: no-repeat, no-repeat;',
        '  transform: translate3d(0px, 0px, 0) scale(1.05);',
        '  transform-origin: center center;',
        '  transition: transform 0.55s cubic-bezier(0.22, 0.61, 0.36, 1);',
        '  will-change: transform;',
        '}',
        'body[data-ds-dark-theme] .dsss-wallpaper {',
        '  background-image: ' + layers(dark) + ';',
        '}',
      ].join('\n');
    }

    /**
     * Sidebar wallpaper: painted on the layout's own sidebar column, so its
     * width, collapse, and drag all keep working without us measuring anything.
     * The selector matches the column's CSS-module class name.
     */
    function sideWallpaperCss(sideUrl, veil, tint) {
      if (!sideUrl) return '';
      const requested = typeof veil === 'number' ? veil : 0.55;
      const scrim = Math.max(0, Math.min(1, requested));
      const light = rgbaRgb(scrimRgb(tint, 'light'), scrim);
      const dark = rgbaRgb(scrimRgb(tint, 'dark'), scrim);
      const body = (scrim) =>
        [
          '  background-image: linear-gradient(' + scrim + ', ' + scrim + '), url("' + sideUrl + '") !important;',
          '  background-size: cover, cover !important;',
          '  background-position: center center, center center !important;',
          '  background-repeat: no-repeat, no-repeat !important;',
        ].join('\n');
      return [
        '[class*="sidebarCol"] {',
        body(light),
        '}',
        'body[data-ds-dark-theme] [class*="sidebarCol"] {',
        body(dark),
        '}',
      ].join('\n');
    }

    /* ------------------------------------------------------------------ */
    /* Local state                                                         */
    /* ------------------------------------------------------------------ */

    const SURFACE_KEYS = ['panel', 'composer', 'bubble', 'card', 'dialog'];
    const SURFACE_LABELS = {
      panel: 'surfacePanel',
      composer: 'surfaceComposer',
      bubble: 'surfaceBubble',
      card: 'surfaceCard',
      dialog: 'surfaceDialog',
    };
    const SURFACE_DEFAULTS = {
      bubble: '[data-message-bubble]',
      card: '[class*="fileCard"]',
    };

    function normalizeSurfaces(value) {
      const source = value && typeof value === 'object' ? value : {};
      const clamp = (input, min, max, fallback) =>
        typeof input === 'number' && isFinite(input) ? Math.max(min, Math.min(max, input)) : fallback;
      const out = {};
      for (const key of SURFACE_KEYS) {
        const entry = source[key];
        if (
          entry &&
          typeof entry === 'object' &&
          isDataUrl(entry.image) &&
          typeof entry.selector === 'string' &&
          entry.selector.length > 0 &&
          entry.selector.length < 200
        ) {
          out[key] = {
            selector: entry.selector,
            image: entry.image,
            // Alignment and zoom let the picture be framed by hand.
            x: clamp(entry.x, 0, 100, 50),
            y: clamp(entry.y, 0, 100, 50),
            zoom: clamp(entry.zoom, 100, 300, 100),
            // How much of the picture shows through the scrim.
            opacity: clamp(entry.opacity, 0, 90, 90),
          };
        } else {
          out[key] = null;
        }
      }
      return out;
    }

    /** Derives a stable-enough, narrow selector from a clicked element. */
    function describeTarget(node) {
      let element = node;
      while (element && element !== document.body) {
        if (element.getAttribute) {
          const known = ['data-message-bubble', 'data-tool-call', 'data-conversation-composer-overlay'];
          for (const attribute of known) {
            if (element.hasAttribute(attribute)) return '[' + attribute + ']';
          }
          const className = typeof element.className === 'string' ? element.className : '';
          // Intersect up to three meaty class tokens: one short token such as
          // "card" would otherwise match half the interface.
          const tokens = (className.match(/[A-Za-z][A-Za-z0-9]{4,}/g) || [])
            .filter((token) => !/\d/.test(token))
            .sort((a, b) => b.length - a.length)
            .slice(0, 3);
          if (tokens.length) {
            return tokens.map((token) => '[class*="' + token + '"]').join('');
          }
        }
        element = element.parentElement;
      }
      return null;
    }

    /** Wallpapers bound to user-picked surfaces. */
    function surfacesCss(surfaces, veil, tint) {
      if (!surfaces) return '';
      const alphaOf = (entry) => {
        const level = typeof entry.opacity === 'number' ? entry.opacity : 90;
        return Math.max(0.35, Math.min(0.95, 0.95 - (level / 100) * 0.65));
      };
      const rule = (selector, scrim, image, x, y, zoom) =>
        [
          selector + ' {',
          // The image is painted above the surface fill, so no transparency hack.
          '  background-image: linear-gradient(' + scrim + ', ' + scrim + '), url("' + image + '") !important;',
          '  background-size: cover, ' + (zoom === 100 ? 'cover' : zoom + '% auto') + ' !important;',
          '  background-position: center center, ' + x + '% ' + y + '% !important;',
          '  background-repeat: no-repeat, no-repeat !important;',
          '}',
        ].join('\n');
      const parts = [];
      for (const key of SURFACE_KEYS) {
        const entry = surfaces[key];
        if (!entry) continue;
        const alpha = alphaOf(entry);
        parts.push(rule(entry.selector, rgbaRgb(scrimRgb(tint, 'light'), alpha), entry.image, entry.x, entry.y, entry.zoom));
        parts.push(
          rule(
            'body[data-ds-dark-theme] ' + entry.selector,
            rgbaRgb(scrimRgb(tint, 'dark'), alpha),
            entry.image,
            entry.x,
            entry.y,
            entry.zoom,
          ),
        );
      }
      return parts.join('\n');
    }

    const STATE_VERSION = 2;
    const FISH_DEFAULTS = { enabled: true, count: 6, glow: 0.85, schoolCount: 60, schoolInterval: 120, parallax: true };
    const DEFAULT_STATE = {
      skinId: 'default',
      image: null,
      sideImage: null,
      surfaces: normalizeSurfaces(null),
      veil: 0.55,
      sideVeil: 0.55,
      tint: null,
      fish: FISH_DEFAULTS,
      stateVersion: STATE_VERSION,
      updatedAt: 0,
    };
    const DATA_URL = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/;
    const HOST_STATE_PATH = '/skin-studio-state';

    function isSkinId(value) {
      if (value === 'default' || value === 'custom') return true;
      return PRESETS.some((preset) => preset.id === value);
    }

    function normalizeFish(value) {
      const source = value && typeof value === 'object' ? value : {};
      const count =
        typeof source.count === 'number' && isFinite(source.count)
          ? Math.max(1, Math.min(20, Math.round(source.count)))
          : FISH_DEFAULTS.count;
      const glow =
        typeof source.glow === 'number' && isFinite(source.glow)
          ? Math.max(0.15, Math.min(1, source.glow))
          : FISH_DEFAULTS.glow;
      const schoolCount =
        typeof source.schoolCount === 'number' && isFinite(source.schoolCount)
          ? Math.max(10, Math.min(150, Math.round(source.schoolCount)))
          : FISH_DEFAULTS.schoolCount;
      const schoolInterval =
        typeof source.schoolInterval === 'number' && isFinite(source.schoolInterval)
          ? Math.max(20, Math.min(600, Math.round(source.schoolInterval)))
          : FISH_DEFAULTS.schoolInterval;
      return {
        enabled: source.enabled !== false,
        count,
        glow,
        schoolCount,
        schoolInterval,
        parallax: source.parallax !== false,
      };
    }

    function isDataUrl(value) {
      if (typeof value !== 'string' || value.length <= 512 || value.length >= 3000000) return false;
      const payload = value.slice(value.indexOf(',') + 1);
      return payload.length > 0 && payload.length % 4 === 0 && DATA_URL.test(value);
    }

    /** Accepts a stored or Host payload and returns a state this plugin can use. */
    function normalizeState(parsed) {
      if (!parsed || typeof parsed !== 'object') return Object.assign({}, DEFAULT_STATE);
      const image = isDataUrl(parsed.image) ? parsed.image : null;
      const sideImage = isDataUrl(parsed.sideImage) ? parsed.sideImage : null;
      const veil =
        typeof parsed.veil === 'number' && parsed.veil >= VEIL_MIN && parsed.veil <= VEIL_MAX ? parsed.veil : DEFAULT_STATE.veil;
      // The sidebar keeps its own strength; until it is set it follows the
      // backdrop value that was stored with the skin.
      const sideVeil =
        typeof parsed.sideVeil === 'number' && parsed.sideVeil >= VEIL_MIN && parsed.sideVeil <= VEIL_MAX
          ? parsed.sideVeil
          : veil;
      const tint = typeof parsed.tint === 'string' && hexToRgb(parsed.tint) ? rgbToHex(hexToRgb(parsed.tint)) : null;
      let skinId = isSkinId(parsed.skinId) ? parsed.skinId : 'default';
      if (skinId === 'custom' && !image) skinId = 'default';
      return {
        skinId,
        image,
        sideImage,
        surfaces: normalizeSurfaces(parsed.surfaces),
        veil,
        sideVeil,
        tint,
        fish: normalizeFish(parsed.fish),
        stateVersion: typeof parsed.stateVersion === 'number' ? parsed.stateVersion : 1,
        updatedAt: typeof parsed.updatedAt === 'number' ? parsed.updatedAt : 0,
      };
    }

    function loadState() {
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (!raw) return Object.assign({}, DEFAULT_STATE);
        return normalizeState(JSON.parse(raw));
      } catch (error) {
        return Object.assign({}, DEFAULT_STATE);
      }
    }

    /**
     * The Desktop app serves the page on a random loopback port, so
     * localStorage is keyed by an origin that changes on every launch. The Host
     * half keeps the durable copy; localStorage stays as an instant cache.
     */
    async function loadHostState() {
      try {
        const response = await fetch(HOST_STATE_PATH, {
          headers: { accept: 'application/json' },
          cache: 'no-store',
        });
        if (!response.ok) return null;
        return normalizeState(await response.json());
      } catch (error) {
        return null;
      }
    }

    let syncTimer = null;
    let lastSynced = null;

    function syncHost(state, immediate) {
      if (typeof fetch !== 'function' || !state) return;
      let body;
      try {
        body = JSON.stringify(state);
      } catch (error) {
        return;
      }
      if (body === lastSynced) return;
      if (syncTimer !== null) {
        window.clearTimeout(syncTimer);
        syncTimer = null;
      }
      const push = () => {
        syncTimer = null;
        lastSynced = body;
        // No `keepalive`: the browser caps keepalive bodies at 64 KB, and the
        // state carries a compressed picture, so that option made every save of
        // a picture skin fail silently.
        fetch(HOST_STATE_PATH, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body,
        }).catch(() => {
          lastSynced = null;
        });
      };
      if (immediate) push();
      else syncTimer = window.setTimeout(push, 600);
    }

    function persist(state) {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
        return true;
      } catch (error) {
        return false;
      }
    }

    const store = {
      state: loadState(),
      listeners: new Set(),
      timer: null,
      get() {
        return this.state;
      },
      subscribe(listener) {
        this.listeners.add(listener);
        return () => {
          this.listeners.delete(listener);
        };
      },
      emit() {
        for (const listener of Array.from(this.listeners)) {
          try {
            listener();
          } catch (error) {
            /* one broken subscriber must not stop the others */
          }
        }
      },
      cancelPersist() {
        if (this.timer !== null) {
          window.clearTimeout(this.timer);
          this.timer = null;
        }
      },
      flush() {
        this.cancelPersist();
        const saved = persist(this.state);
        syncHost(this.state, true);
        return saved;
      },
      /** Replace the whole state from the Host copy, then cache it locally. */
      adopt(next) {
        this.state = Object.assign({}, next);
        persist(this.state);
        this.emit();
      },
      /**
       * `defer` keeps a slider drag from serializing the whole picture data URL
       * on every input event; the caller flushes once the gesture settles.
       */
      set(patch, options) {
        this.state = Object.assign({}, this.state, patch, { updatedAt: Date.now() });
        if (options && options.defer) {
          this.cancelPersist();
          this.timer = window.setTimeout(() => {
            this.timer = null;
            persist(this.state);
            syncHost(this.state);
          }, 400);
          this.emit();
          return true;
        }
        const saved = this.flush();
        this.emit();
        return saved;
      },
    };

    // v1 tuned its scrim much heavier than v2 does, so an existing choice is
    // shifted once instead of leaving the picture as faint as before.
    if (store.state.stateVersion !== STATE_VERSION) {
      const migrated = Object.assign({}, store.state, {
        veil: Math.max(VEIL_MIN, Math.min(VEIL_MAX, store.state.veil - 0.15)),
        stateVersion: STATE_VERSION,
        updatedAt: Date.now(),
      });
      store.state = migrated;
      persist(migrated);
      syncHost(migrated);
    }

    /* ------------------------------------------------------------------ */
    /* Stylesheets                                                         */
    /* ------------------------------------------------------------------ */

    function createStyleSink(builtin) {
      if (builtin && typeof builtin.insert === 'function') {
        let dispose = null;
        return {
          set(css) {
            if (dispose) {
              try {
                dispose();
              } catch (error) {
                /* already released */
              }
              dispose = null;
            }
            if (css) dispose = builtin.insert(css);
          },
          clear() {
            this.set('');
          },
        };
      }

      let element = null;
      return {
        set(css) {
          if (!css) {
            if (element && element.parentNode) element.parentNode.removeChild(element);
            element = null;
            return;
          }
          if (!element) {
            element = document.createElement('style');
            element.setAttribute('data-dsh-skin-studio', '');
            document.head.appendChild(element);
          }
          element.textContent = css;
        },
        clear() {
          this.set('');
        },
      };
    }

    const STATIC_CSS = [
      '.dsss { display: grid; gap: 22px; padding: 2px 0 28px; color: var(--dsw-alias-label-primary); }',
      '.dsss-head { display: grid; gap: 6px; }',
      '.dsss-title { margin: 0; font-size: 15px; font-weight: 600; line-height: 1.4; }',
      '.dsss-desc { margin: 0; max-width: 62ch; font-size: 13px; line-height: 1.65; color: var(--dsw-alias-label-secondary); }',
      '.dsss-block { display: grid; gap: 10px; }',
      '.dsss-label { margin: 0; font-size: 13px; font-weight: 600; line-height: 1.5; color: var(--dsw-alias-label-primary); }',
      '.dsss-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(158px, 1fr)); gap: 12px; }',
      '.dsss-card { position: relative; display: grid; gap: 9px; padding: 9px; border-radius: 12px; border: 1px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-layer-1); color: inherit; font: inherit; text-align: left; cursor: pointer; transition: border-color 120ms ease, background-color 120ms ease; }',
      '.dsss-card:hover { border-color: var(--dsw-alias-border-l2); }',
      '.dsss-card[aria-pressed="true"] { border-color: var(--dsw-alias-brand-primary); }',
      '.dsss-card:focus-visible { outline: 2px solid var(--dsw-focus-ring-color, var(--dsw-alias-brand-primary)); outline-offset: 2px; }',
      '.dsss-card[disabled] { opacity: 0.6; cursor: default; }',
      '.dsss-swatch { position: relative; display: block; height: 76px; border-radius: 8px; overflow: hidden; border: 1px solid var(--dsw-alias-border-l1); }',
      '.dsss-half { position: absolute; top: 0; bottom: 0; width: 50%; padding: 10px; }',
      '.dsss-half[data-side="left"] { left: 0; }',
      '.dsss-half[data-side="right"] { right: 0; }',
      '.dsss-half-bar { position: absolute; left: 13px; top: 13px; width: calc(100% - 26px); height: 5px; border-radius: 3px; opacity: 0.85; }',
      '.dsss-half-dot { position: absolute; right: 13px; bottom: 12px; width: 11px; height: 11px; border-radius: 50%; }',
      '.dsss-half-panel { position: absolute; left: 12px; right: 12px; top: 34px; height: 16px; border-radius: 5px; border: 1px solid; opacity: 0.95; }',
      '.dsss-thumb { position: absolute; inset: 0; background-position: center; background-size: cover; }',
      '.dsss-card-text { display: grid; gap: 2px; }',
      '.dsss-card-name { font-size: 13px; font-weight: 600; line-height: 1.4; }',
      '.dsss-card-note { font-size: 12px; line-height: 1.4; color: var(--dsw-alias-label-secondary); }',
      '.dsss-badge { position: absolute; top: 8px; right: 8px; padding: 1px 6px; border-radius: 999px; border: 1px solid var(--dsw-alias-brand-primary); background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-brand-primary); font-size: 11px; line-height: 1.5; }',
      '.dsss-drop { display: grid; gap: 4px; place-items: center; padding: 24px 16px; border-radius: 12px; border: 1px dashed var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-secondary); text-align: center; cursor: pointer; }',
      '.dsss-drop[data-over="true"] { border-color: var(--dsw-alias-brand-primary); color: var(--dsw-alias-label-primary); }',
      '.dsss-drop:focus-visible { outline: 2px solid var(--dsw-focus-ring-color, var(--dsw-alias-brand-primary)); outline-offset: 2px; }',
      '.dsss-drop-title { font-size: 13px; font-weight: 600; color: var(--dsw-alias-label-primary); }',
      '.dsss-drop-hint { max-width: 46ch; font-size: 12px; line-height: 1.5; }',
      '.dsss-preview { position: relative; height: 132px; border-radius: 12px; border: 1px solid var(--dsw-alias-border-l1); background-color: var(--dsw-alias-bg-layer-2); background-position: center center; background-size: cover; overflow: hidden; }',
      '.dsss-preview[data-over="true"] { border-color: var(--dsw-alias-brand-primary); }',
      '.dsss-preview-veil { position: absolute; inset: 0; }',
      '.dsss-row { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }',
      '.dsss-btn { padding: 6px 12px; border-radius: 8px; border: 1px solid var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); font: inherit; font-size: 13px; line-height: 1.5; cursor: pointer; }',
      '.dsss-btn:hover { background: var(--dsw-alias-bg-layer-2); }',
      '.dsss-btn:focus-visible { outline: 2px solid var(--dsw-focus-ring-color, var(--dsw-alias-brand-primary)); outline-offset: 2px; }',
      '.dsss-btn[data-primary="true"] { border-color: var(--dsw-alias-brand-primary); color: var(--dsw-alias-brand-primary); }',
      '.dsss-btn[disabled] { opacity: 0.55; cursor: default; }',
      '.dsss-veil { display: grid; gap: 2px; font-size: 12px; color: var(--dsw-alias-label-secondary); }',
      '.dsss-veil-row { display: inline-flex; align-items: center; gap: 8px; }',
      '.dsss-veil input { width: 150px; accent-color: var(--dsw-alias-brand-primary); }',
      '.dsss-tint { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; font-size: 12px; color: var(--dsw-alias-label-secondary); }',
      '.dsss-tint-swatches { display: inline-flex; flex-wrap: wrap; align-items: center; gap: 6px; }',
      '.dsss-tint-swatch { width: 20px; height: 20px; padding: 0; border-radius: 50%; border: 1px solid var(--dsw-alias-border-l2); cursor: pointer; }',
      '.dsss-tint-swatch[aria-pressed="true"] { box-shadow: 0 0 0 2px var(--dsw-alias-bg-layer-2), 0 0 0 3px var(--dsw-alias-brand-primary); }',
      '.dsss-tint-swatch:focus-visible { outline: 2px solid var(--dsw-focus-ring-color, var(--dsw-alias-brand-primary)); outline-offset: 2px; }',
      '.dsss-tint-swatch[disabled] { opacity: 0.55; cursor: default; }',
      '.dsss-tint-picker { width: 26px; height: 20px; padding: 0; border: 1px solid var(--dsw-alias-border-l2); border-radius: 6px; background: none; cursor: pointer; }',
      '.dsss-tint-none { padding: 3px 8px; font-size: 12px; }',
      '.dsss-side-thumb { width: 44px; height: 44px; border-radius: 8px; border: 1px solid var(--dsw-alias-border-l1); background-size: cover; background-position: center center; }',
      '.dsss-pick-hint { position: fixed; top: 18px; left: 50%; transform: translateX(-50%); z-index: 2147483001; padding: 8px 14px; border-radius: 999px; background: rgba(10, 14, 22, 0.92); color: #ffffff; font-size: 12px; line-height: 1.4; pointer-events: none; box-shadow: 0 6px 20px rgba(0, 0, 0, 0.35); }',
      '.dsss-adjust { position: fixed; inset: 0; z-index: 2147483002; display: grid; place-items: center; background: rgba(6, 10, 16, 0.55); }',
      '.dsss-adjust-card { display: grid; gap: 12px; padding: 16px; border-radius: 14px; background: var(--dsw-alias-bg-layer-1); border: 1px solid var(--dsw-alias-border-l2); box-shadow: 0 18px 50px rgba(0, 0, 0, 0.45); }',
      '.dsss-adjust-title { font-size: 13px; font-weight: 600; color: var(--dsw-alias-label-primary); }',
      '.dsss-adjust-box { border-radius: 10px; border: 1px solid var(--dsw-alias-border-l1); background-repeat: no-repeat; cursor: grab; touch-action: none; }',
      '.dsss-adjust-row { display: flex; align-items: center; gap: 10px; font-size: 12px; color: var(--dsw-alias-label-secondary); }',
      '.dsss-adjust-row input[type="range"] { flex: 1; accent-color: var(--dsw-alias-brand-primary); }',
      '.dsss-adjust-actions { display: flex; justify-content: flex-end; gap: 8px; }',
      '.dsss-surface-list { display: grid; gap: 10px; }',
      '.dsss-surface-item { display: grid; gap: 6px; }',
      '.dsss-surface-adjust { display: flex; flex-wrap: wrap; gap: 12px; padding-left: 72px; }',
      '.dsss-surface-row { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; font-size: 12px; }',
      '.dsss-surface-name { min-width: 64px; color: var(--dsw-alias-label-primary); }',
      '.dsss-surface-selector { max-width: 220px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 11px; color: var(--dsw-alias-label-secondary); }',
      '.dsss-motion-hint { margin: 0; font-size: 12px; line-height: 1.6; color: var(--dsw-alias-label-secondary); }',
      '.dsss-fish { position: fixed; inset: 0; width: 100%; height: 100%; pointer-events: none; }',
      '.dsss-notice { margin: 0; font-size: 12px; line-height: 1.5; color: var(--dsw-alias-label-secondary); }',
      '.dsss-notice[data-kind="error"] { color: var(--dsw-alias-state-error-primary); }',
      '.dsss-note { margin: 0; padding-top: 12px; border-top: 1px solid var(--dsw-alias-border-l1); font-size: 12px; line-height: 1.6; color: var(--dsw-alias-label-secondary); }',
    ].join('\n');

    /* ------------------------------------------------------------------ */
    /* Picture intake                                                      */
    /* ------------------------------------------------------------------ */

    function readImageFile(file) {
      return new Promise((resolve, reject) => {
        if (!file || typeof file.type !== 'string' || file.type.indexOf('image/') !== 0) {
          reject(new Error('not an image'));
          return;
        }
        if (typeof file.size === 'number' && file.size > MAX_UPLOAD_BYTES) {
          const error = new Error('too large');
          error.code = 'too_large';
          reject(error);
          return;
        }
        const reader = new FileReader();
        reader.onerror = () => reject(new Error('read failed'));
        reader.onload = () => {
          const image = new Image();
          image.onerror = () => reject(new Error('decode failed'));
          image.onload = () => {
            try {
              const maxWidth = 1680;
              const maxHeight = 1050;
              const width = image.naturalWidth || image.width;
              const height = image.naturalHeight || image.height;
              if (!width || !height) {
                reject(new Error('empty image'));
                return;
              }
              const scale = Math.min(1, maxWidth / width, maxHeight / height);
              const canvas = document.createElement('canvas');
              canvas.width = Math.max(1, Math.round(width * scale));
              canvas.height = Math.max(1, Math.round(height * scale));
              const context = canvas.getContext('2d');
              if (!context) {
                reject(new Error('canvas unavailable'));
                return;
              }
              context.imageSmoothingQuality = 'high';
              // JPEG has no alpha; paint an opaque base so a transparent PNG
              // does not turn black behind the picture.
              context.fillStyle = '#12141A';
              context.fillRect(0, 0, canvas.width, canvas.height);
              context.drawImage(image, 0, 0, canvas.width, canvas.height);
              let quality = 0.86;
              let url = canvas.toDataURL('image/jpeg', quality);
              while (url.length > 1400000 && quality > 0.5) {
                quality -= 0.1;
                url = canvas.toDataURL('image/jpeg', quality);
              }
              resolve(url);
            } catch (error) {
              reject(error);
            }
          };
          image.src = String(reader.result);
        };
        reader.readAsDataURL(file);
      });
    }

    /* ------------------------------------------------------------------ */
    /* Components                                                          */
    /* ------------------------------------------------------------------ */

    const NEUTRAL_LIGHT = { bgBase: '#F7F7F8', label1: '#3A3A40', brand: '#7A7A85', border1: '#E3E3E7', panel: '#FFFFFF' };
    const NEUTRAL_DARK = { bgBase: '#232327', label1: '#ECECF0', brand: '#9A9AA6', border1: '#3A3A42', panel: '#2C2C32' };

    function PaletteHalf(props) {
      const palette = props.palette;
      return h(
        'span',
        { className: 'dsss-half', 'data-side': props.side, style: { background: palette.bgBase } },
        h('span', { className: 'dsss-half-bar', style: { background: palette.label1 } }),
        h('span', {
          className: 'dsss-half-panel',
          style: { background: palette.panel || palette.layer1 || palette.bgBase, borderColor: palette.border1 },
        }),
        h('span', { className: 'dsss-half-dot', style: { background: palette.brand } }),
      );
    }

    function SkinCard(props) {
      const swatchChildren = [];
      if (props.image) {
        swatchChildren.push(h('span', { key: 'thumb', className: 'dsss-thumb', style: { backgroundImage: 'url("' + props.image + '")' } }));
      } else if (props.light && props.dark) {
        swatchChildren.push(
          h(PaletteHalf, { key: 'light', side: 'left', palette: props.light }),
          h(PaletteHalf, { key: 'dark', side: 'right', palette: props.dark }),
        );
      }

      const children = [
        h('span', { className: 'dsss-swatch', key: 'swatch' }, swatchChildren),
        h(
          'span',
          { className: 'dsss-card-text', key: 'text' },
          h('span', { className: 'dsss-card-name' }, props.name),
          props.note ? h('span', { className: 'dsss-card-note' }, props.note) : null,
        ),
      ];
      if (props.active) children.push(h('span', { className: 'dsss-badge', key: 'badge' }, props.activeLabel));

      return h(
        'button',
        {
          type: 'button',
          className: 'dsss-card',
          disabled: !!props.disabled,
          'aria-pressed': props.active ? 'true' : 'false',
          'aria-label': props.note ? props.name + ' · ' + props.note : props.name,
          onClick: props.onPick,
        },
        children,
      );
    }

    function SkinIcon(props) {
      const size = props && typeof props.size === 'number' ? props.size : 16;
      return h(
        'svg',
        { viewBox: '0 0 20 20', width: size, height: size, 'aria-hidden': 'true', focusable: 'false' },
        h('path', {
          d: 'M10 2.7c-4 0-7.2 3-7.2 6.7 0 2.7 1.7 4.8 4.1 4.8h1.2c.9 0 1.5.6 1.5 1.3 0 .5-.3.9-.3 1.5 0 .8.6 1.4 1.5 1.4 3.4 0 6.4-3.1 6.4-7.1 0-4.2-3.3-8.6-7.2-8.6Z',
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 1.4,
          strokeLinejoin: 'round',
        }),
        h('circle', { cx: 7.6, cy: 8.7, r: 1.05, fill: 'currentColor' }),
        h('circle', { cx: 10.8, cy: 7.1, r: 1.05, fill: 'currentColor' }),
        h('circle', { cx: 13.6, cy: 9.6, r: 1.05, fill: 'currentColor' }),
      );
    }

    function drawFish(context, item, palette, now, glow) {
      const size = item.size;
      const length = size * 2.6;
      const height = size * 0.78;
      const wag = Math.sin(now * 0.007 + item.phase) * size * 0.5;

      context.save();
      context.translate(item.x, item.y);
      context.rotate(item.angle);
      // Keep the fish upright when it swims left (a bare π rotation would put it
      // on its back).
      if (Math.cos(item.angle) < 0) context.scale(1, -1);
      context.globalAlpha = item.alpha * glow;
      if (item.flat) {
        context.shadowBlur = 0;
      } else {
        context.shadowColor = palette.glow;
        context.shadowBlur = size * (palette.blur || 2.4);
      }
      context.fillStyle = palette.body;

      // Tail.
      context.beginPath();
      context.moveTo(-length * 0.42, 0);
      context.quadraticCurveTo(-length * 0.72, -height * 0.85 + wag * 0.6, -length * 0.9, -height * 0.62 + wag);
      context.quadraticCurveTo(-length * 0.74, wag * 0.4, -length * 0.9, height * 0.62 + wag);
      context.quadraticCurveTo(-length * 0.72, height * 0.85 + wag * 0.6, -length * 0.42, 0);
      context.closePath();
      context.fill();

      // Body.
      context.beginPath();
      context.moveTo(length * 0.52, 0);
      context.quadraticCurveTo(length * 0.05, -height, -length * 0.42, 0);
      context.quadraticCurveTo(length * 0.05, height, length * 0.52, 0);
      context.closePath();
      if (palette.rim) {
        context.strokeStyle = palette.rim;
        context.lineWidth = Math.max(0.6, size * 0.13);
        context.lineJoin = 'round';
        context.stroke();
      }
      context.fill();

      // Dorsal fin.
      context.beginPath();
      context.moveTo(-length * 0.02, -height * 0.92);
      context.quadraticCurveTo(length * 0.16, -height * 1.7, length * 0.3, -height * 0.72);
      context.closePath();
      context.fill();

      // Eye.
      context.shadowBlur = 0;
      context.fillStyle = palette.eye || 'rgba(8, 24, 40, 0.55)';
      context.beginPath();
      context.arc(length * 0.28, -height * 0.18, Math.max(0.9, size * 0.12), 0, Math.PI * 2);
      context.fill();

      context.restore();
    }


    /**
     * Wallpaper layer: the picture lives in its own fixed element so parallax can
     * move it with a single inline transform. (A CSS variable on <html> would
     * restyle the whole document on every pointer move and stutter the fish.)
     */
    function WallpaperLayer() {
      React.useEffect(() => {
        const node = document.createElement('div');
        node.className = 'dsss-wallpaper';
        node.setAttribute('aria-hidden', 'true');
        document.body.appendChild(node);
        const reduced =
          typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        let last = 0;
        function setTransform(x, y) {
          node.style.transform =
            'translate3d(' + (x * -7).toFixed(1) + 'px, ' + (y * -5).toFixed(1) + 'px, 0) scale(1.05)';
        }
        function onPointerMove(event) {
          if (reduced) return;
          if (!normalizeFish(store.get().fish).parallax) return;
          const now = performance.now();
          if (now - last < 80) return;
          last = now;
          const x = (event.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
          const y = (event.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
          setTransform(x, y);
        }
        const timer = window.setInterval(() => {
          if (!normalizeFish(store.get().fish).parallax) setTransform(0, 0);
        }, 600);
        window.addEventListener('pointermove', onPointerMove, { passive: true });
        return () => {
          window.clearInterval(timer);
          window.removeEventListener('pointermove', onPointerMove, { passive: true });
          if (node.parentNode) node.parentNode.removeChild(node);
        };
      }, []);

      return null;
    }

    /**
     * Ambient layer: glowing fish drift across the whole window. It draws into
     * one fixed canvas above the columns (below dialogs), reads the live state
     * every frame, and honours `prefers-reduced-motion`.
     */
    function FishLayer() {
      const [holder] = React.useState(() => ({ canvas: null }));

      React.useEffect(() => {
        const canvas = holder.canvas;
        if (!canvas) return undefined;
        const context = canvas.getContext('2d');
        if (!context) return undefined;
        if (typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
          return undefined;
        }

        // Splashes live on their own canvas above dialogs, while the fish stay on
        // the in-frame canvas below them.
        const splashCanvas = document.createElement('canvas');
        splashCanvas.setAttribute('data-dsh-skin-splash', '');
        splashCanvas.style.cssText =
          'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:2147483000;';
        document.body.appendChild(splashCanvas);
        const splashContext = splashCanvas.getContext('2d');

        let frame = 0;
        let width = 0;
        let height = 0;
        let last = 0;
        let fish = [];
        let school = [];
        let splashes = [];
        let ripples = [];
        let lure = null;
        let nextSchoolAt = 0;
        let zone = { left: 0, right: 0, active: false };
        let measuredAt = 0;

        /**
         * The reading column is the composer's column: fish are kept out of it
         * and swim in the gutters instead. Falls back to a sidebar estimate when
         * the composer cannot be measured.
         */
        function measureColumn() {
          let center = 0;
          let half = 0;
          let composerTop = 0;
          try {
            const nodes = document.querySelectorAll('textarea, [contenteditable="true"]');
            let best = null;
            for (const node of nodes) {
              const rect = node.getBoundingClientRect();
              if (rect.width < 260 || rect.height < 16) continue;
              if (rect.bottom < height * 0.35) continue;
              if (!best || rect.width > best.width) best = rect;
            }
            if (best) {
              center = best.left + best.width / 2;
              half = best.width / 2;
              composerTop = best.top;
            }
          } catch (error) {
            center = 0;
          }
          if (!center || !half) {
            const left = Math.min(340, width * 0.19);
            const span = Math.max(1, width - left);
            center = left + span / 2;
            half = span / 2;
          }
          half = Math.min(half + 70, width * 0.45, 560);
          const left = Math.max(0, center - half - 20);
          const right = Math.min(width, center + half + 20);

          // Only the transcript rectangle is off-limits: the header above it and
          // the composer below it stay swimmable.
          let top = 0;
          try {
            const tabs = document.querySelectorAll('[role="tablist"]');
            for (const node of tabs) {
              const rect = node.getBoundingClientRect();
              if (rect.width < 60 || rect.bottom <= 24) continue;
              if (rect.left < left - 80 || rect.right > right + 80) continue;
              top = Math.max(top, rect.bottom);
            }
          } catch (error) {
            top = 0;
          }
          if (!top) top = Math.max(60, (composerTop || height) - height * 0.86);
          // Stop above the composer card (its toolbar row sits above the field).
          const bottom = composerTop ? composerTop - 60 : height - 180;
          zone = {
            left,
            right,
            top,
            bottom: Math.max(top + 60, bottom),
            active: right - left > 160 && right - left < width - 40,
          };
        }

        /** Seaweed grows from the bottom edge of the empty side gutters. */
        function buildSeaweed() {
          strands = [];
          const right = width - 8;
          let from = Math.max(zone.right + 8, width * 0.55);
          // Always leave a workable band: a bad column measurement must not
          // wipe the seaweed out entirely.
          if (right - from < 140) from = Math.max(8, right - 250);
          const span = right - from;
          if (span < 80) return;
          // A bed of blades spread across the band, with mixed heights.
          const count = Math.max(4, Math.min(14, Math.round(span / 26)));
          for (let index = 0; index < count; index += 1) {
            const length = 80 + Math.random() * 250;
            strands.push({
              x: from + 6 + Math.random() * Math.max(1, span - 12),
              baseY: height + 10,
              length,
              width: 8 + Math.random() * 8,
              phase: Math.random() * Math.PI * 2,
              speed: 0.7 + Math.random() * 0.5,
              amp: length * (0.12 + Math.random() * 0.08),
              hook: (Math.random() - 0.5) * 1.6,
              alpha: 0.85 + Math.random() * 0.15,
            });
          }
          // The left gutter is the sidebar, so seaweed is planted only on the
          // side that is reliably empty.
        }

        // Cartoon seaweed: dark-green blades with a near-black outline, growing
        // out of a small pebble, matching the reference the user supplied.
        /** Glossy kelp palette derived from the user's accent color. */
        function seagrassPalette() {
          const tint = hexToRgb(store.get().tint) || [61, 139, 216];
          // Deep body: the accent pushed toward near-black, not toward white.
          const body = mixRgb(tint, [3, 7, 14], 0.55);
          return {
            shadow: rgbToHex(mixRgb(body, [1, 3, 8], 0.8)),
            mid: rgbToHex(body),
            light: rgbToHex(mixRgb(body, [255, 255, 255], 0.18)),
            shine: rgbToHex(mixRgb(body, [255, 255, 255], 0.32)),
          };
        }

        /** Centre line of one blade: x, y and half-width per sample. */
        function bladeCenter(blade, sway) {
          const steps = 28;
          const points = [];
          for (let index = 0; index <= steps; index += 1) {
            const t = index / steps;
            const wave = Math.sin(t * 4.2 + blade.phase) * blade.width * 1.6 * Math.pow(t, 0.8);
            const curl = blade.hook * blade.width * 2.2 * Math.pow(t, 3);
            const x = blade.x + sway * Math.pow(t, 1.4) + wave + curl;
            const y = blade.baseY - blade.length * t;
            const half = Math.max(0.4, blade.width * Math.pow(1 - t, 0.72));
            points.push([x, y, half]);
          }
          return points;
        }

        function traceRibbon(points, scale, shift) {
          context.beginPath();
          context.moveTo(points[0][0] - points[0][2] * scale + shift, points[0][1]);
          for (let index = 1; index < points.length; index += 1) {
            context.lineTo(points[index][0] - points[index][2] * scale + shift, points[index][1]);
          }
          for (let index = points.length - 1; index >= 0; index -= 1) {
            context.lineTo(points[index][0] + points[index][2] * scale + shift, points[index][1]);
          }
          context.closePath();
        }

        function drawBlade(blade, sway, glow, palette) {
          const points = bladeCenter(blade, sway);
          let minX = Infinity;
          let maxX = -Infinity;
          for (const point of points) {
            if (point[0] - point[2] < minX) minX = point[0] - point[2];
            if (point[0] + point[2] > maxX) maxX = point[0] + point[2];
          }
          // Across-the-blade shading: dark edges, bright centre-left highlight.
          const gradient = context.createLinearGradient(minX, 0, maxX, 0);
          gradient.addColorStop(0, palette.shadow);
          gradient.addColorStop(0.2, palette.mid);
          gradient.addColorStop(0.44, palette.light);
          gradient.addColorStop(0.62, palette.mid);
          gradient.addColorStop(1, palette.shadow);

          context.globalAlpha = glow * blade.alpha;
          context.fillStyle = gradient;
          traceRibbon(points, 1, 0);
          context.fill();

          // Specular stripe: a narrower ribbon nudged toward the lit edge.
          context.globalAlpha = glow * blade.alpha * 0.35;
          context.fillStyle = palette.shine;
          traceRibbon(points, 0.28, -blade.width * 0.16);
          context.fill();
        }

        function drawSeaweed(now, glow) {
          if (!strands.length) {
            buildSeaweed();
            if (!strands.length) return;
          }
          const palette = seagrassPalette();
          for (const strand of strands) {
            const wobble = Math.sin(now * 0.00055 * strand.speed + strand.phase);
            const sway = wobble * strand.amp + pointer.lean * 18;
            drawBlade(strand, sway, glow, palette);
          }
          context.globalAlpha = 1;
        }

        function resize() {
          const dpr = Math.min(2, window.devicePixelRatio || 1);
          width = window.innerWidth;
          height = window.innerHeight;
          canvas.width = Math.max(1, Math.round(width * dpr));
          canvas.height = Math.max(1, Math.round(height * dpr));
          canvas.style.width = width + 'px';
          canvas.style.height = height + 'px';
          context.setTransform(dpr, 0, 0, dpr, 0, 0);
          if (splashContext) {
            splashCanvas.width = Math.max(1, Math.round(width * dpr));
            splashCanvas.height = Math.max(1, Math.round(height * dpr));
            splashContext.setTransform(dpr, 0, 0, dpr, 0, 0);
          }
          measureColumn();
        }

        /** One-shot self-check, readable from the Host state file. */
        function reportDiag() {
          try {
            const rect = canvas.getBoundingClientRect();
            store.set({
              diag: {
                w: Math.round(width),
                h: Math.round(height),
                css: [Math.round(rect.width), Math.round(rect.height)],
                dpr: Math.round((canvas.width / Math.max(1, rect.width)) * 100) / 100,
                zone: [Math.round(zone.left), Math.round(zone.top), Math.round(zone.right), Math.round(zone.bottom)],
                at: Math.round(performance.now()),
              },
            });
          } catch (error) {
            /* the report is best effort */
          }
        }

        function makeFish() {
          let x = Math.random() * Math.max(1, width);
          let y = Math.random() * Math.max(1, height);
          if (zone.active) {
            // Resample until the spawn point is outside the transcript rectangle.
            for (let attempt = 0; attempt < 30; attempt += 1) {
              const inside = x > zone.left && x < zone.right && y > zone.top && y < zone.bottom;
              if (!inside) break;
              x = Math.random() * Math.max(1, width);
              y = Math.random() * Math.max(1, height);
            }
          }
          return {
            x,
            y,
            angle: Math.random() * Math.PI * 2,
            speed: 18 + Math.random() * 26,
            size: 6 + Math.random() * 7,
            phase: Math.random() * Math.PI * 2,
            turn: (Math.random() - 0.5) * 0.55,
            alpha: 0.5 + Math.random() * 0.45,
          };
        }

        /** A long, comet-shaped school led by one point: the formation is rigid,
         *  but the whole school turns when the leader's heading changes. */
        function spawnSchool(settings) {
          const fromLeft = Math.random() < 0.5;
          const dir = fromLeft ? 1 : -1;
          const count = Math.max(10, Math.min(150, Math.round(settings.schoolCount)));
          const lane = height * (0.26 + Math.random() * 0.44);
          const speed = 80 + Math.random() * 40;
          const startX = fromLeft ? -60 : width + 60;
          const herd = {
            x: startX,
            y: lane,
            heading: dir > 0 ? 0 : Math.PI,
            dir,
            speed,
            turn: 1.0 + Math.random() * 0.6,
            wanderPhase: Math.random() * Math.PI * 2,
            wanderAmp: 0.08 + Math.random() * 0.12,
            travel: 0,
            maxS: 0,
            trail: [],
          };
          let cursor = 0;
          for (let index = 0; index < count; index += 1) {
            // The gap between neighbours grows with the index: a tight head and
            // a tail that thins out, instead of an evenly spaced ribbon.
            cursor += 9 + 0.12 * Math.pow(index, 1.2);
            herd.maxS = cursor;
            // Soft bell-shaped lateral spread: dense in the middle, thinning out
            // toward the edges, and wider down the tail. No fixed rails.
            const spread = Math.min(190, 55 + cursor * 0.08);
            const bell = (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;
            school.push({
              herd,
              // Along-track jitter breaks the even "beads on a string" spacing.
              s: Math.max(2, cursor + (Math.random() - 0.5) * 26),
              l: bell * spread,
              size: 5.5 + Math.random() * 3 - Math.min(1, cursor / 1000),
              phase: Math.random() * Math.PI * 2,
              alpha: 0.5 + Math.random() * 0.35,
              // A startled fish detaches from the formation for good: no regroup.
              fled: false,
              px: 0,
              py: 0,
              baseAngle: 0,
              wigglePhase: 0,
              wiggleAmp: 0,
              fledAt: 0,
              // Many small fish: skip the shadow blur to stay smooth.
              flat: true,
            });
          }
        }

        /** A click throws a small fan of droplets plus one surface ripple. */
        function spawnSplash(x, y) {
          if (splashes.length > 320) return;
          const count = 9 + Math.floor(Math.random() * 7);
          for (let index = 0; index < count; index += 1) {
            const angle = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.25;
            const speed = 55 + Math.random() * 150;
            splashes.push({
              x,
              y,
              vx: Math.cos(angle) * speed,
              vy: Math.sin(angle) * speed,
              size: 1.1 + Math.random() * 2.2,
              age: 0,
              life: 0.4 + Math.random() * 0.45,
            });
          }
          ripples.push({ x, y, age: 0, life: 0.55 });
        }

        /** Interpolated point on the leader's trail, `target` ms in the past. */
        function sampleTrail(herd, target) {
          const trail = herd.trail;
          if (!trail.length) return null;
          if (target <= trail[0].t) {
            const first = trail[0];
            const behind = (first.t - target) * herd.speed;
            return {
              x: first.x - Math.cos(first.heading) * behind,
              y: first.y - Math.sin(first.heading) * behind,
              heading: first.heading,
            };
          }
          let low = 0;
          let high = trail.length - 1;
          while (low < high) {
            const mid = (low + high + 1) >> 1;
            if (trail[mid].t <= target) low = mid;
            else high = mid - 1;
          }
          const from = trail[low];
          const to = trail[Math.min(low + 1, trail.length - 1)];
          const span = Math.max(1, to.t - from.t);
          const ratio = Math.min(1, Math.max(0, (target - from.t) / span));
          let delta = to.heading - from.heading;
          while (delta > Math.PI) delta -= Math.PI * 2;
          while (delta < -Math.PI) delta += Math.PI * 2;
          return {
            x: from.x + (to.x - from.x) * ratio,
            y: from.y + (to.y - from.y) * ratio,
            heading: from.heading + delta * ratio,
          };
        }

        /** Light/dark is owned by the app's Appearance switch. */
        function isDarkScheme() {
          return !!(
            document.body &&
            (document.body.hasAttribute('data-ds-dark-theme') ||
              (document.documentElement && document.documentElement.hasAttribute('data-ds-dark-theme')))
          );
        }

        function colors(dark) {
          const tint = hexToRgb(store.get().tint) || [79, 216, 255];
          if (dark) {
            const lift = (value) => Math.min(255, Math.round(value + 110));
            return {
              glow: 'rgba(' + tint[0] + ', ' + tint[1] + ', ' + tint[2] + ', 0.85)',
              body: 'rgba(' + lift(tint[0]) + ', ' + lift(tint[1]) + ', 255, 0.95)',
              eye: 'rgba(8, 24, 40, 0.55)',
              blur: 2.4,
              rim: null,
            };
          }
          // Day: the accent is too pale on a white page, so the body goes deep
          // and saturated, the halo gets wider, and a thin white rim keeps the
          // silhouette readable on bright pictures.
          const deep = mixRgb(tint, [8, 44, 82], 0.5);
          const halo = mixRgb(tint, [0, 70, 140], 0.3);
          return {
            glow: 'rgba(' + halo[0] + ', ' + halo[1] + ', ' + halo[2] + ', 0.95)',
            body: 'rgba(' + deep[0] + ', ' + deep[1] + ', ' + deep[2] + ', 0.97)',
            eye: 'rgba(255, 255, 255, 0.9)',
            blur: 3.4,
            rim: 'rgba(255, 255, 255, 0.55)',
          };
        }

        function tick(now) {
          frame = window.requestAnimationFrame(tick);
          const settings = normalizeFish(store.get().fish);
          if (!settings.enabled) {
            context.clearRect(0, 0, width, height);
            if (splashContext) splashContext.clearRect(0, 0, width, height);
            last = now;
            return;
          }
          while (fish.length > settings.count) fish.pop();
          while (fish.length < settings.count) fish.push(makeFish());

          const dt = last ? Math.min(48, now - last) / 1000 : 0.016;
          last = now;
          if (!measuredAt || now - measuredAt > 1200) {
            measuredAt = now;
            measureColumn();
          }
          const palette = colors(isDarkScheme());

          context.clearRect(0, 0, width, height);
          for (const item of fish) {
            // Gentle oscillating wander: a constant turn rate would make the fish
            // swim in circles forever.
            item.angle += Math.sin(now * 0.0006 + item.phase) * 0.55 * dt;
            item.x += Math.cos(item.angle) * item.speed * dt;
            item.y += Math.sin(item.angle) * item.speed * dt;

            // The transcript rectangle is a wall: bounce off its nearest edge.
            if (
              zone.active &&
              item.x > zone.left &&
              item.x < zone.right &&
              item.y > zone.top &&
              item.y < zone.bottom
            ) {
              const gapLeft = item.x - zone.left;
              const gapRight = zone.right - item.x;
              const gapTop = item.y - zone.top;
              const gapBottom = zone.bottom - item.y;
              const nearest = Math.min(gapLeft, gapRight, gapTop, gapBottom);
              if (nearest === gapTop) {
                item.y = zone.top;
                item.angle = -item.angle;
              } else if (nearest === gapBottom) {
                item.y = zone.bottom;
                item.angle = -item.angle;
              } else if (nearest === gapLeft) {
                item.x = zone.left;
                item.angle = Math.atan2(Math.sin(item.angle), -1);
              } else {
                item.x = zone.right;
                item.angle = Math.atan2(Math.sin(item.angle), 1);
              }
            }

            // Window borders are passable: swim out one side, back in the other.
            if (item.x < -60) item.x = width + 60;
            if (item.x > width + 60) item.x = -60;
            if (item.y < -60) item.y = height + 60;
            if (item.y > height + 60) item.y = -60;

            // Same click lure as the small fish: turn toward it gradually, then
            // carry on — a change of heading, not a magnet.
            if (lure && now < lure.until) {
              const toX = lure.x - item.x;
              const toY = lure.y - item.y;
              if (Math.hypot(toX, toY) < 460) {
                const desired = Math.atan2(toY, toX);
                let delta = desired - item.angle;
                while (delta > Math.PI) delta -= Math.PI * 2;
                while (delta < -Math.PI) delta += Math.PI * 2;
                item.angle += delta * Math.min(1, 2.2 * dt);
              }
            }

            drawFish(context, item, palette, now, settings.glow);
          }

          // Passing schools: one every ~25-45 s, crossing the window and gone.
          if (!nextSchoolAt) nextSchoolAt = now + 15000;
          if (now > nextSchoolAt) {
            spawnSchool(settings);
            const base = Math.max(20, settings.schoolInterval) * 1000;
            nextSchoolAt = now + base * (0.75 + Math.random() * 0.5);
          }
          // One rigid formation: the herd point carries the whole school, and a
          // click only changes its heading, so the shape stays intact.
          if (school.length) {
            const herd = school[0].herd;
            if (lure && now < lure.until) {
              const desired = Math.atan2(lure.y - herd.y, lure.x - herd.x);
              let delta = desired - herd.heading;
              while (delta > Math.PI) delta -= Math.PI * 2;
              while (delta < -Math.PI) delta += Math.PI * 2;
              herd.heading += delta * Math.min(1, herd.turn * dt);
            } else {
              // Ease back toward the normal crossing direction, then weave: the
              // steering term makes the whole school travel on a slow arc again.
              const base = herd.dir > 0 ? 0 : Math.PI;
              let delta = base - herd.heading;
              while (delta > Math.PI) delta -= Math.PI * 2;
              while (delta < -Math.PI) delta += Math.PI * 2;
              herd.heading += delta * Math.min(1, 0.18 * dt);
              herd.heading +=
                Math.sin(now * 0.00045 + herd.wanderPhase) * herd.wanderAmp * dt;
            }
            herd.travel += herd.speed * dt;
            herd.x += Math.cos(herd.heading) * herd.speed * dt;
            herd.y += Math.sin(herd.heading) * herd.speed * dt;
            herd.trail.push({ t: now, x: herd.x, y: herd.y, heading: herd.heading });
            const keepFor = herd.maxS / Math.max(20, herd.speed) + 1.5;
            while (herd.trail.length > 2 && now - herd.trail[0].t > keepFor * 1000) {
              herd.trail.shift();
            }
            if (herd.travel > herd.maxS + width + 1200) school.length = 0;
          }

          for (let index = school.length - 1; index >= 0; index -= 1) {
            const item = school[index];

            // A startled fish has left the school: it darts off, then keeps
            // turning and slowing like a real fish until it leaves the window.
            if (item.fled) {
              // Escape heading is mostly fixed, with a small sway: no circling.
              item.baseAngle += (Math.random() - 0.5) * 0.25 * dt;
              item.angle = item.baseAngle + Math.sin(now * 0.0025 + item.wigglePhase) * item.wiggleAmp;
              item.speed += (item.cruise - item.speed) * Math.min(1, 2.4 * dt);
              item.px += Math.cos(item.angle) * item.speed * dt;
              item.py += Math.sin(item.angle) * item.speed * dt;
              item.x = item.px;
              item.y = item.py;
              const outside =
                item.x < -260 ||
                item.x > width + 260 ||
                item.y < -260 ||
                item.y > height + 260;
              if (outside || now - item.fledAt > 12000) {
                school.splice(index, 1);
              } else if (
                item.x > -160 &&
                item.x < width + 160 &&
                item.y > -160 &&
                item.y < height + 160
              ) {
                drawFish(context, item, palette, now, settings.glow);
              }
              continue;
            }

            const herd = item.herd;
            // Each fish rides the leader's trail: turns travel down the body, so
            // the school bends like a ribbon instead of rotating like a stick.
            const sample = sampleTrail(herd, now - (item.s / Math.max(20, herd.speed)) * 1000);
            if (!sample) continue;
            const cos = Math.cos(sample.heading);
            const sin = Math.sin(sample.heading);
            item.x = sample.x - sin * item.l;
            item.y = sample.y + cos * item.l;
            item.angle = sample.heading + Math.sin(now * 0.0016 + item.phase) * 0.06;
            if (
              item.x > -160 &&
              item.x < width + 160 &&
              item.y > -160 &&
              item.y < height + 160
            ) {
              drawFish(context, item, palette, now, settings.glow);
            }
          }

          // Click splashes: droplets with gravity, plus an expanding ripple.
          // They are drawn on the splash canvas so a dialog cannot hide them.
          if (splashContext) {
            splashContext.clearRect(0, 0, width, height);
          for (let index = splashes.length - 1; index >= 0; index -= 1) {
            const drop = splashes[index];
            drop.age += dt;
            if (drop.age >= drop.life) {
              splashes.splice(index, 1);
              continue;
            }
            drop.vy += 420 * dt;
            drop.vx *= Math.max(0, 1 - 1.6 * dt);
            drop.x += drop.vx * dt;
            drop.y += drop.vy * dt;
            const remain = 1 - drop.age / drop.life;
            splashContext.globalAlpha = remain * 0.9 * settings.glow;
            splashContext.fillStyle = palette.body;
            splashContext.beginPath();
            splashContext.arc(drop.x, drop.y, drop.size * (0.4 + remain * 0.8), 0, Math.PI * 2);
            splashContext.fill();
          }
          for (let index = ripples.length - 1; index >= 0; index -= 1) {
            const ripple = ripples[index];
            ripple.age += dt;
            if (ripple.age >= ripple.life) {
              ripples.splice(index, 1);
              continue;
            }
            const progress = ripple.age / ripple.life;
            const radius = 6 + progress * 34;
            splashContext.globalAlpha = (1 - progress) * 0.55 * settings.glow;
            splashContext.strokeStyle = palette.glow;
            splashContext.lineWidth = 2 * (1 - progress) + 0.5;
            splashContext.beginPath();
            splashContext.ellipse(ripple.x, ripple.y, radius, radius * 0.55, 0, 0, Math.PI * 2);
            splashContext.stroke();
          }
            splashContext.globalAlpha = 1;
          }
        }

        function onVisibility() {
          if (document.visibilityState === 'hidden') {
            if (frame) {
              window.cancelAnimationFrame(frame);
              frame = 0;
            }
          } else if (!frame) {
            last = 0;
            frame = window.requestAnimationFrame(tick);
          }
        }

        resize();
        window.addEventListener('resize', resize);
        document.addEventListener('visibilitychange', onVisibility);

        const onPointerDown = (event) => {
          const settings = normalizeFish(store.get().fish);
          if (!settings.enabled) return;
          spawnSplash(event.clientX, event.clientY);

          // The lure belongs to the main panel only: a click inside a dialog, an
          // editable field, or the composer area must not steer the fish.
          const target = event.target;
          const closest = (selector) =>
            target && typeof target.closest === 'function' ? target.closest(selector) : null;
          const inDialog = closest('[role="dialog"], [role="alertdialog"], [aria-modal="true"]');
          const inField = closest('textarea, input, [contenteditable="true"]');
          const inComposer =
            zone.active &&
            event.clientX > zone.left &&
            event.clientX < zone.right &&
            event.clientY > zone.bottom - 10;
          if (inDialog || inField || inComposer) return;

          lure = { x: event.clientX, y: event.clientY, until: performance.now() + 2600 };
        };
        window.addEventListener('pointerdown', onPointerDown, { passive: true });

        // Fast pointer swipes startle the small fish near the cursor.
        const pointerState = { x: 0, y: 0, t: 0 };
        const onPointerMove = (event) => {
          const stamp = performance.now();
          const elapsed = Math.max(1, stamp - pointerState.t);
          const speed =
            Math.hypot(event.clientX - pointerState.x, event.clientY - pointerState.y) / elapsed;
          pointerState.x = event.clientX;
          pointerState.y = event.clientY;
          pointerState.t = stamp;
          if (speed < 1.1) return;
          for (const item of school) {
            if (item.fled) continue;
            if (!Number.isFinite(item.x)) continue;
            if (Math.hypot(item.x - event.clientX, item.y - event.clientY) > 95) continue;
            const angle =
              Math.atan2(item.y - event.clientY, item.x - event.clientX) + (Math.random() - 0.5) * 2.4;
            item.fled = true;
            item.px = item.x;
            item.py = item.y;
            item.angle = angle;
            // A quick dart, then the fish settles into its own cruising speed and
            // keeps swimming forward instead of stalling.
            item.speed = 110 + Math.random() * 70;
            item.cruise = 60 + Math.random() * 60;
            item.baseAngle = angle;
            item.wigglePhase = Math.random() * Math.PI * 2;
            item.wiggleAmp = 0.18 + Math.random() * 0.3;
            item.fledAt = stamp;
          }
        };
        window.addEventListener('pointermove', onPointerMove, { passive: true });

        frame = window.requestAnimationFrame(tick);

        return () => {
          if (frame) window.cancelAnimationFrame(frame);
          window.removeEventListener('resize', resize);
          document.removeEventListener('visibilitychange', onVisibility);
          window.removeEventListener('pointerdown', onPointerDown);
          window.removeEventListener('pointermove', onPointerMove);
          if (splashCanvas.parentNode) splashCanvas.parentNode.removeChild(splashCanvas);
        };
      }, []);

      return h('canvas', {
        className: 'dsss-fish',
        'aria-hidden': 'true',
        ref: (node) => {
          holder.canvas = node;
        },
      });
    }

    function createSkinSection(env) {
      const t = env.t;
      const actions = env.actions;
      const schemeOf = env.schemeOf;
      const picker = env.picker;

      return function SkinSection(props) {
        const [revision, setRevision] = React.useState(0);
        const [busy, setBusy] = React.useState(false);
        const [notice, setNotice] = React.useState(null);
        const [dragOver, setDragOver] = React.useState(false);
        const [holder] = React.useState(() => ({
          input: null,
          sideInput: null,
          actions: null,
          drop: null,
          busy: false,
          generation: 0,
          alive: true,
        }));

        React.useEffect(() => {
          holder.alive = true;
          const unsubscribe = store.subscribe(() => setRevision((value) => value + 1));
          return () => {
            holder.alive = false;
            unsubscribe();
          };
        }, []);

        const state = store.get();
        const scheme = schemeOf();
        const activeCustom = state.skinId === 'custom' && !!state.image;
        const fish = normalizeFish(state.fish);

        function motionRange(id, label, value, min, max, step, text, onChange) {
          return h(
            'span',
            { className: 'dsss-veil', key: id },
            h(
              'span',
              { className: 'dsss-veil-row' },
              h('label', { htmlFor: id }, label),
              h('input', {
                id,
                type: 'range',
                min,
                max,
                step,
                value,
                'aria-valuetext': text,
                onChange: (event) => onChange(Number(event.target.value)),
              }),
              h('span', null, text),
            ),
          );
        }

        function pickFile() {
          if (holder.busy || !holder.input) return;
          holder.input.click();
        }

        function handleFiles(files) {
          const file = files && files[0];
          if (!file || holder.busy) return;
          const generation = holder.generation + 1;
          holder.generation = generation;
          holder.busy = true;
          setBusy(true);
          setNotice(null);
          readImageFile(file)
            .then((dataUrl) => {
              if (!holder.alive || holder.generation !== generation) return;
              holder.busy = false;
              const saved = actions.setImage(dataUrl);
              setBusy(false);
              setNotice({ kind: saved ? 'ok' : 'error', text: saved ? t('saved') : t('quota') });
              window.setTimeout(() => {
                if (holder.actions) holder.actions.focus();
              }, 0);
            })
            .catch((error) => {
              if (!holder.alive || holder.generation !== generation) return;
              holder.busy = false;
              setBusy(false);
              setNotice({ kind: 'error', text: error && error.code === 'too_large' ? t('tooLarge') : t('failed') });
            });
        }

        /** Drops an in-flight read so a newer choice is not overwritten. */
        function cancelPending() {
          holder.generation += 1;
          holder.busy = false;
          setBusy(false);
        }

        /** Same intake as the main backdrop, kept for the sidebar slot. */
        function handleSideFile(files) {
          const file = files && files[0];
          if (!file || holder.busy) return;
          const generation = holder.generation + 1;
          holder.generation = generation;
          holder.busy = true;
          setBusy(true);
          setNotice(null);
          readImageFile(file)
            .then((dataUrl) => {
              if (!holder.alive || holder.generation !== generation) return;
              holder.busy = false;
              const saved = actions.setSideImage(dataUrl);
              setBusy(false);
              setNotice({ kind: saved ? 'ok' : 'error', text: saved ? t('saved') : t('quota') });
            })
            .catch((error) => {
              if (!holder.alive || holder.generation !== generation) return;
              holder.busy = false;
              setBusy(false);
              setNotice({ kind: 'error', text: error && error.code === 'too_large' ? t('tooLarge') : t('failed') });
            });
        }

        function onDropFiles(files) {
          handleFiles(files);
        }

        /** Resolve a surface target without closing the settings panel. */
        function startSurfacePick(key) {
          if (holder.busy) return;
          if (key === 'dialog' || key === 'composer') {
            // The dialog and the composer are found by structure, so no click.
            const node = key === 'dialog' ? dialogNode() : composerNode();
            if (!node) return;
            const selector =
              key === 'dialog' ? detectDialogSelector() : composerSelector(node);
            if (!selector) return;
            let rect = null;
            try {
              rect = node.getBoundingClientRect();
            } catch (error) {
              rect = null;
            }
            picker.chooseImage(key, selector, rect);
            return;
          }
          if (key === 'bubble' || key === 'card') {
            // These two keep their known selector: choosing again only swaps
            // the picture instead of asking for a click.
            const stored = normalizeSurfaces(store.get().surfaces)[key];
            const selector = (stored && stored.selector) || SURFACE_DEFAULTS[key];
            if (!selector) return;
            let rect = null;
            try {
              const node = document.querySelector(selector);
              if (node) rect = node.getBoundingClientRect();
            } catch (error) {
              rect = null;
            }
            picker.chooseImage(key, selector, rect);
            return;
          }
          picker.start(key, t('surfacePicking'));
          if (props && typeof props.close === 'function') props.close();
        }

        /** The composer card: the editable field, or the card around it. */
        function composerNode() {
          try {
            const nodes = document.querySelectorAll('textarea, [contenteditable="true"]');
            let best = null;
            for (const node of nodes) {
              const rect = node.getBoundingClientRect();
              if (rect.width < 260 || rect.height < 16) continue;
              if (rect.bottom < window.innerHeight * 0.35) continue;
              if (!best || rect.width > best.rect.width) best = { node, rect };
            }
            if (!best) return null;
            let element = best.node;
            let candidate = best.node;
            const limit = best.rect.width * 1.3 + 30;
            for (let depth = 0; depth < 7 && element && element !== document.body; depth += 1) {
              const rect = element.getBoundingClientRect();
              if (rect.width > limit) break;
              if (rect.height >= best.rect.height) candidate = element;
              element = element.parentElement;
            }
            return candidate;
          } catch (error) {
            return null;
          }
        }

        function composerSelector(node) {
          if (!node) return null;
          const classes = Array.from(node.classList || []).filter((name) => /^[A-Za-z0-9_-]+$/.test(name));
          if (classes.length) return classes.map((name) => '[class~="' + name + '"]').join('');
          return describeTarget(node);
        }

        /** Finds the settings panel around this section. */
        function dialogNode() {
          let element = document.querySelector('.dsss');
          while (element && element !== document.body) {
            const className = typeof element.className === 'string' ? element.className : '';
            if (/panel/i.test(className)) return element;
            element = element.parentElement;
          }
          return null;
        }

        function detectDialogSelector() {
          const node = dialogNode();
          if (!node) return null;
          return describeTarget(node);
        }

        function dialogRect() {
          const node = dialogNode();
          if (!node) return null;
          try {
            return node.getBoundingClientRect();
          } catch (error) {
            return null;
          }
        }

        const cards = [
          h(SkinCard, {
            key: 'default',
            name: t('default'),
            note: t('defaultNote'),
            light: NEUTRAL_LIGHT,
            dark: NEUTRAL_DARK,
            active: state.skinId === 'default',
            activeLabel: t('active'),
            disabled: busy,
            onPick: () => {
              if (holder.busy) return;
              cancelPending();
              setNotice(null);
              actions.choose('default');
            },
          }),
        ];
        for (const preset of PRESETS) {
          cards.push(
            h(SkinCard, {
              key: preset.id,
              name: t(preset.nameKey),
              note: t('adaptive'),
              light: preset.light,
              dark: preset.dark,
              active: state.skinId === preset.id,
              activeLabel: t('active'),
              disabled: busy,
              onPick: () => {
                if (holder.busy) return;
                cancelPending();
                setNotice(null);
                actions.choose(preset.id);
              },
            }),
          );
        }
        if (state.image) {
          cards.push(
            h(SkinCard, {
              key: 'custom',
              name: t('custom'),
              note: t('customNote'),
              image: state.image,
              active: activeCustom,
              activeLabel: t('active'),
              disabled: busy,
              onPick: () => {
                if (holder.busy) return;
                cancelPending();
                setNotice(null);
                actions.choose('custom');
              },
            }),
          );
        }

        const previewAlpha = Math.max(0, Math.min(1, state.veil));
        const veilStyle = { background: rgbaRgb(scrimRgb(state.tint, scheme), previewAlpha) };

        const customChildren = [h('h3', { className: 'dsss-label', key: 'label' }, t('customTitle'))];

        if (state.image) {
          customChildren.push(
            h(
              'div',
              {
                className: 'dsss-preview',
                key: 'preview',
                style: { backgroundImage: 'url("' + state.image + '")' },
                'data-over': dragOver ? 'true' : 'false',
                onDragOver: (event) => {
                  event.preventDefault();
                  setDragOver(true);
                },
                onDragLeave: (event) => {
                  if (!event.currentTarget.contains(event.relatedTarget)) setDragOver(false);
                },
                onDrop: (event) => {
                  event.preventDefault();
                  setDragOver(false);
                  onDropFiles(event.dataTransfer && event.dataTransfer.files);
                },
              },
              h('span', { className: 'dsss-preview-veil', style: veilStyle }),
            ),
          );

          const row = [];
          if (!activeCustom) {
            row.push(
              h(
                'button',
                { key: 'use', type: 'button', className: 'dsss-btn', 'data-primary': 'true', disabled: busy, onClick: () => {
                  if (holder.busy) return;
                  actions.choose('custom');
                } },
                t('useImage'),
              ),
            );
          }
          row.push(
            h('button', { key: 'change', type: 'button', className: 'dsss-btn', disabled: busy, onClick: pickFile }, busy ? t('working') : t('change')),
            h(
              'button',
              {
                key: 'remove',
                type: 'button',
                className: 'dsss-btn',
                disabled: busy,
                onClick: () => {
                  if (holder.busy) return;
                  cancelPending();
                  setNotice(null);
                  actions.removeImage();
                  window.setTimeout(() => {
                    if (holder.drop) holder.drop.focus();
                  }, 0);
                },
              },
              t('remove'),
            ),
          );
          row.push(
            h(
              'span',
              { key: 'veil', className: 'dsss-veil' },
              h(
                'span',
                { className: 'dsss-veil-row' },
                h('label', { htmlFor: 'dsss-veil-range' }, t('veil')),
                h('input', {
                  id: 'dsss-veil-range',
                  type: 'range',
                  min: 0,
                  max: 100,
                  step: 1,
                  value: Math.round(state.veil * 100),
                  'aria-valuetext': Math.round(state.veil * 100) + '%',
                  onChange: (event) => actions.setVeil(Number(event.target.value) / 100),
                  onPointerUp: () => actions.flushVeil(),
                  onKeyUp: () => actions.flushVeil(),
                  onBlur: () => actions.flushVeil(),
                }),
                h('span', null, Math.round(state.veil * 100) + '%'),
              ),
              h('span', null, t('veilHint')),
            ),
          );
          customChildren.push(
            h('div', {
              className: 'dsss-row',
              key: 'row',
              ref: (node) => {
                holder.actions = node;
              },
              tabIndex: -1,
            }, row),
          );

          customChildren.push(
            h(
              'div',
              { className: 'dsss-tint', key: 'tint' },
              h('span', { className: 'dsss-tint-label' }, t('tint')),
              h(
                'span',
                { className: 'dsss-tint-swatches' },
                TINTS.map((item) =>
                  h('button', {
                    key: item.color,
                    type: 'button',
                    className: 'dsss-tint-swatch',
                    style: { background: item.color },
                    title: t(item.nameKey),
                    'aria-label': t(item.nameKey),
                    'aria-pressed': state.tint === item.color.toLowerCase() ? 'true' : 'false',
                    disabled: busy,
                    onClick: () => {
                      if (holder.busy) return;
                      actions.setTint(item.color);
                    },
                  }),
                ),
                h('input', {
                  key: 'custom-color',
                  type: 'color',
                  className: 'dsss-tint-picker',
                  value: state.tint || '#2F6FD0',
                  title: t('tintCustom'),
                  'aria-label': t('tintCustom'),
                  onChange: (event) => actions.setTint(event.target.value),
                }),
                h(
                  'button',
                  {
                    key: 'none',
                    type: 'button',
                    className: 'dsss-btn dsss-tint-none',
                    disabled: busy || !state.tint,
                    onClick: () => actions.setTint(null),
                  },
                  t('tintNone'),
                ),
              ),
            ),
          );
        } else {
          customChildren.push(
            h(
              'div',
              {
                key: 'drop',
                className: 'dsss-drop',
                role: 'button',
                tabIndex: 0,
                ref: (node) => {
                  holder.drop = node;
                },
                'data-over': dragOver ? 'true' : 'false',
                'aria-busy': busy ? 'true' : 'false',
                onClick: pickFile,
                onKeyDown: (event) => {
                  if (event.repeat) return;
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    pickFile();
                  }
                },
                onDragOver: (event) => {
                  event.preventDefault();
                  setDragOver(true);
                },
                onDragLeave: (event) => {
                  if (!event.currentTarget.contains(event.relatedTarget)) setDragOver(false);
                },
                onDrop: (event) => {
                  event.preventDefault();
                  setDragOver(false);
                  handleFiles(event.dataTransfer && event.dataTransfer.files);
                },
              },
              h('span', { className: 'dsss-drop-title' }, busy ? t('working') : t('dropTitle')),
              h('span', { className: 'dsss-drop-hint' }, t('dropHint')),
            ),
          );
        }

        return h(
          'div',
          { className: 'dsss' },
          h(
            'header',
            { className: 'dsss-head' },
            h('h2', { className: 'dsss-title' }, t('title')),
            h('p', { className: 'dsss-desc' }, t('description')),
          ),
          h(
            'section',
            { className: 'dsss-block', role: 'group', 'aria-label': t('builtin') },
            h('h3', { className: 'dsss-label' }, t('builtin')),
            h('div', { className: 'dsss-grid' }, cards),
          ),
          h('section', { className: 'dsss-block' }, customChildren),
          h(
            'section',
            { className: 'dsss-block', key: 'side-wallpaper' },
            h('h3', { className: 'dsss-label' }, t('sideWallpaper')),
            h(
              'div',
              { className: 'dsss-row' },
              state.sideImage
                ? h('span', {
                    className: 'dsss-side-thumb',
                    style: { backgroundImage: 'url("' + state.sideImage + '")' },
                  })
                : null,
              h(
                'button',
                {
                  type: 'button',
                  className: 'dsss-btn',
                  disabled: busy,
                  onClick: () => {
                    if (holder.busy) return;
                    if (holder.sideInput) holder.sideInput.click();
                  },
                },
                state.sideImage ? t('sideWallpaperChange') : t('sideWallpaperPick'),
              ),
              state.sideImage
                ? h(
                    'button',
                    {
                      type: 'button',
                      className: 'dsss-btn',
                      disabled: busy,
                      onClick: () => {
                        if (holder.busy) return;
                        setNotice(null);
                        actions.removeSideImage();
                      },
                    },
                    t('sideWallpaperRemove'),
                  )
                : null,
            ),
            motionRange(
              'dsss-side-veil',
              t('sideVeil'),
              Math.round(state.sideVeil * 100),
              0,
              100,
              1,
              Math.round(state.sideVeil * 100) + '%',
              (value) => actions.setSideVeil(value / 100),
            ),
            h('p', { className: 'dsss-motion-hint' }, t('sideWallpaperHint')),
            h('input', {
              ref: (node) => {
                holder.sideInput = node;
              },
              type: 'file',
              accept: 'image/*',
              tabIndex: -1,
              'aria-hidden': 'true',
              style: { display: 'none' },
              onChange: (event) => {
                handleSideFile(event.target.files);
                event.target.value = '';
              },
            }),
          ),
          h(
            'section',
            { className: 'dsss-block', key: 'surfaces' },
            h('h3', { className: 'dsss-label' }, t('surfaceTitle')),
            h(
              'div',
              { className: 'dsss-surface-list' },
              SURFACE_KEYS.map((key) => {
                const entry = state.surfaces[key];
                return h(
                  'div',
                  { className: 'dsss-surface-item', key },
                  h(
                    'div',
                    { className: 'dsss-surface-row' },
                    h('span', { className: 'dsss-surface-name' }, t(SURFACE_LABELS[key])),
                    entry
                      ? h('span', {
                          className: 'dsss-side-thumb',
                          style: { backgroundImage: 'url("' + entry.image + '")' },
                        })
                      : null,
                    h(
                      'span',
                      { className: 'dsss-surface-selector' },
                      entry ? entry.selector : t('surfaceUnset'),
                    ),
                    h(
                      'button',
                      {
                        type: 'button',
                        className: 'dsss-btn',
                        disabled: busy,
                        onClick: () => startSurfacePick(key),
                      },
                      entry ? t('surfaceRepick') : t('surfacePick'),
                    ),
                    entry
                      ? h(
                          'button',
                          {
                            type: 'button',
                            className: 'dsss-btn',
                            disabled: busy,
                            onClick: () => {
                              if (holder.busy) return;
                              setNotice(null);
                              actions.removeSurface(key);
                            },
                          },
                          t('sideWallpaperRemove'),
                        )
                      : null,
                  ),
                  entry
                    ? h(
                        'div',
                        { className: 'dsss-surface-adjust' },
                        motionRange(
                          'dsss-surface-opacity-' + key,
                          t('surfaceOpacity'),
                          entry.opacity,
                          0,
                          90,
                          5,
                          Math.round(entry.opacity) + '%',
                          (value) => actions.setSurfaceOpacity(key, value),
                        ),
                        h(
                          'button',
                          {
                            type: 'button',
                            className: 'dsss-btn',
                            disabled: busy,
                            onClick: () => actions.reframeSurface(key),
                          },
                          t('surfaceReframe'),
                        ),
                      )
                    : null,
                );
              }),
            ),
            h('p', { className: 'dsss-motion-hint' }, t('surfaceHint')),
          ),
          h(
            'section',
            { className: 'dsss-block', key: 'motion', role: 'group', 'aria-label': t('motion') },
            h('h3', { className: 'dsss-label' }, t('motion')),
            h(
              'div',
              { className: 'dsss-row' },
              h(
                'button',
                {
                  type: 'button',
                  className: 'dsss-btn',
                  'data-primary': fish.enabled ? 'true' : 'false',
                  'aria-pressed': fish.enabled ? 'true' : 'false',
                  onClick: () => actions.setFish({ enabled: !fish.enabled }),
                },
                fish.enabled ? t('motionOn') : t('motionOff'),
              ),
              h(
                'button',
                {
                  type: 'button',
                  className: 'dsss-btn',
                  'data-primary': fish.parallax ? 'true' : 'false',
                  'aria-pressed': fish.parallax ? 'true' : 'false',
                  onClick: () => actions.setFish({ parallax: !fish.parallax }),
                },
                fish.parallax ? t('parallaxOn') : t('parallaxOff'),
              ),
              motionRange(
                'dsss-fish-count',
                t('motionCount'),
                fish.count,
                1,
                20,
                1,
                String(fish.count),
                (value) => actions.setFish({ count: value }),
              ),
              motionRange(
                'dsss-fish-glow',
                t('motionGlow'),
                fish.glow,
                0.15,
                1,
                0.05,
                Math.round(fish.glow * 100) + '%',
                (value) => actions.setFish({ glow: value }),
              ),
              motionRange(
                'dsss-school-count',
                t('motionSchoolCount'),
                fish.schoolCount,
                10,
                150,
                5,
                String(fish.schoolCount),
                (value) => actions.setFish({ schoolCount: value }),
              ),
              motionRange(
                'dsss-school-interval',
                t('motionSchoolInterval'),
                fish.schoolInterval,
                20,
                600,
                10,
                fish.schoolInterval + 's',
                (value) => actions.setFish({ schoolInterval: value }),
              ),
            ),
            h('p', { className: 'dsss-motion-hint' }, t('motionHint')),
          ),
          notice ? h('p', { className: 'dsss-notice', role: 'status', 'aria-live': 'polite', 'data-kind': notice.kind }, notice.text) : null,
          h('p', { className: 'dsss-note' }, t('note')),
          h('input', {
            ref: (node) => {
              holder.input = node;
            },
            type: 'file',
            accept: 'image/*',
            tabIndex: -1,
            'aria-hidden': 'true',
            style: { display: 'none' },
            onChange: (event) => {
              handleFiles(event.target.files);
              event.target.value = '';
            },
          }),
        );
      };
    }

    /* ------------------------------------------------------------------ */
    /* Plugin                                                              */
    /* ------------------------------------------------------------------ */

    function createController(ctx, skinSink, openPanel) {
      let tokenDispose = null;
      let lastCss = null;
      let frame = 0;
      let disposed = false;
      let probedImage = null;

      function service() {
        return ctx.get('theme');
      }

      function scheduleApply() {
        if (frame) return;
        frame = window.requestAnimationFrame(() => {
          frame = 0;
          apply();
        });
      }

      function apply() {
        if (disposed) return;
        const theme = service();
        if (!theme) return;
        const state = store.get();
        const preset = PRESETS.filter((item) => item.id === state.skinId)[0] || null;
        const customImage = state.skinId === 'custom' && state.image ? state.image : null;

        if (!preset && !customImage) {
          if (lastCss !== '') {
            skinSink.set('');
            lastCss = '';
          }
          if (tokenDispose) {
            try {
              tokenDispose();
            } catch (error) {
              /* already released */
            }
            tokenDispose = null;
          }
          return;
        }

        // A stored data URL that no longer decodes (truncated or tampered) must
        // not leave the page with an invisible backdrop and no way back.
        if (customImage && probedImage !== customImage) {
          probedImage = customImage;
          const probe = new Image();
          probe.onerror = () => {
            if (disposed) return;
            const current = store.get();
            if (current.image !== customImage) return;
            store.set({ image: null, skinId: current.skinId === 'custom' ? 'default' : current.skinId });
            apply();
          };
          probe.src = customImage;
        }

        const light = preset ? preset.light : imagePalette('light', state.tint);
        const dark = preset ? preset.dark : imagePalette('dark', state.tint);
        const css =
          backdropCss(customImage, state.veil, state.tint) +
          (state.skinId === 'custom' ? sideWallpaperCss(state.sideImage, state.sideVeil, state.tint) : '') +
          surfacesCss(state.surfaces, state.veil, state.tint);
        if (css !== lastCss) {
          skinSink.set(css);
          lastCss = css;
        }
        if (typeof theme.overrideTokens === 'function') {
          try {
            // Same source replaces its own layer, so no dispose gap between
            // two consecutive applications (for example while dragging the veil).
            tokenDispose = theme.overrideTokens(SOURCE, tokenOverrides(light, dark));
          } catch (error) {
            console.error('[skin-studio] token override failed', error);
          }
        }
      }

      function dispose() {
        if (disposed) return;
        disposed = true;
        if (frame) {
          window.cancelAnimationFrame(frame);
          frame = 0;
        }
        if (tokenDispose) {
          try {
            tokenDispose();
          } catch (error) {
            /* already released */
          }
          tokenDispose = null;
        }
        try {
          skinSink.clear();
        } catch (error) {
          /* the document may be going away */
        }
        try {
          store.flush();
        } catch (error) {
          /* unload path */
        }
      }

      function schemeOf() {
        const theme = service();
        if (!theme) return 'light';
        try {
          const snapshot = theme.getTheme();
          return snapshot && snapshot.active && snapshot.active.colorScheme === 'dark' ? 'dark' : 'light';
        } catch (error) {
          return 'light';
        }
      }

      return {
        apply,
        dispose,
        schemeOf,
        choose(skinId) {
          if (disposed) return;
          if (skinId === 'custom' && !store.get().image) skinId = 'default';
          store.set({ skinId });
          apply();
        },
        setImage(dataUrl) {
          if (disposed) return false;
          const saved = store.set({ skinId: 'custom', image: dataUrl });
          apply();
          return saved;
        },
        setSideImage(dataUrl) {
          if (disposed) return false;
          const saved = store.set({ skinId: 'custom', sideImage: dataUrl });
          apply();
          return saved;
        },
        setSurface(key, selector, dataUrl, adjust) {
          if (disposed) return false;
          if (SURFACE_KEYS.indexOf(key) === -1) return false;
          const framing = adjust && typeof adjust === 'object' ? adjust : {};
          const next = Object.assign({}, normalizeSurfaces(store.get().surfaces));
          const previous = next[key];
          next[key] = {
            selector,
            image: dataUrl,
            x: typeof framing.x === 'number' ? framing.x : 50,
            y: typeof framing.y === 'number' ? framing.y : 50,
            zoom: typeof framing.zoom === 'number' ? framing.zoom : 100,
            opacity: previous && typeof previous.opacity === 'number' ? previous.opacity : 90,
          };
          const saved = store.set({ surfaces: next });
          apply();
          return saved;
        },
        setSurfaceOpacity(key, value) {
          if (disposed) return;
          const next = Object.assign({}, normalizeSurfaces(store.get().surfaces));
          if (!next[key]) return;
          next[key] = Object.assign({}, next[key], { opacity: value });
          store.set({ surfaces: next }, { defer: true });
          apply();
        },
        reframeSurface(key) {
          if (disposed || typeof openPanel !== 'function') return;
          const entry = normalizeSurfaces(store.get().surfaces)[key];
          if (!entry) return;
          let rect = null;
          try {
            const node = document.querySelector(entry.selector);
            if (node) rect = node.getBoundingClientRect();
          } catch (error) {
            rect = null;
          }
          openPanel(key, entry.selector, entry.image, rect, {
            x: entry.x,
            y: entry.y,
            zoom: entry.zoom,
          });
        },
        removeSurface(key) {
          if (disposed) return;
          if (SURFACE_KEYS.indexOf(key) === -1) return;
          const next = Object.assign({}, normalizeSurfaces(store.get().surfaces));
          next[key] = null;
          store.set({ surfaces: next });
          apply();
        },
        removeSideImage() {
          if (disposed) return;
          store.set({ sideImage: null });
          apply();
        },
        setVeil(value) {
          if (disposed) return;
          const veil = Math.max(VEIL_MIN, Math.min(VEIL_MAX, value));
          store.set({ veil }, { defer: true });
          // One repaint per animation frame keeps a drag from re-publishing the
          // theme dozens of times a second.
          scheduleApply();
        },
        flushVeil() {
          if (disposed) return;
          store.flush();
        },
        setSideVeil(value) {
          if (disposed) return;
          const sideVeil = Math.max(VEIL_MIN, Math.min(VEIL_MAX, value));
          store.set({ sideVeil }, { defer: true });
          scheduleApply();
        },
        flushSideVeil() {
          if (disposed) return;
          store.flush();
        },
        removeImage() {
          if (disposed) return;
          const current = store.get();
          store.set({ image: null, skinId: current.skinId === 'custom' ? 'default' : current.skinId });
          apply();
        },
        setTint(tint) {
          if (disposed) return;
          const value = tint && hexToRgb(tint) ? rgbToHex(hexToRgb(tint)) : null;
          store.set({ tint: value });
          apply();
        },
        setFish(patch) {
          if (disposed) return;
          const current = normalizeFish(store.get().fish);
          store.set({ fish: normalizeFish(Object.assign({}, current, patch)) });
        },
      };
    }

    return {
      inject: ['slots', 'theme'],
      apply(ctx) {
        const t = makeTranslator(ctx);
        let builtinStyles = null;
        try {
          builtinStyles = require('styles');
        } catch (error) {
          builtinStyles = null;
        }

        const staticSink = createStyleSink(builtinStyles);
        const skinSink = createStyleSink(builtinStyles);
        const controller = createController(ctx, skinSink, openAdjustPanel);

        ctx.effect(() => {
          staticSink.set(STATIC_CSS);
          return () => staticSink.clear();
        }, 'skin-studio settings styles');

        ctx.effect(() => () => controller.dispose(), 'skin-studio skin teardown');

        // Keep the page's live preview and the mode-aware copy in step with the
        // Appearance choice; the skin itself needs no listener, since its
        // override layer already carries a light and a dark value.
        try {
          ctx.effect(() => ctx.on('theme/change', () => store.emit()), 'skin-studio theme sync');
        } catch (error) {
          /* the event is optional */
        }

        // A deferred veil write must not be lost when the tab is closed.
        try {
          ctx.effect(() => {
            const flush = () => {
              try {
                if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
                  const body = JSON.stringify(store.state);
                  navigator.sendBeacon(HOST_STATE_PATH, new Blob([body], { type: 'application/json' }));
                }
              } catch (error) {
                /* beacon is best effort */
              }
              store.flush();
            };
            const onVisibility = () => {
              if (document.visibilityState === 'hidden') flush();
            };
            window.addEventListener('pagehide', flush);
            document.addEventListener('visibilitychange', onVisibility);
            return () => {
              window.removeEventListener('pagehide', flush);
              document.removeEventListener('visibilitychange', onVisibility);
            };
          }, 'skin-studio persistence');
        } catch (error) {
          /* persistence is best effort */
        }

        try {
          controller.apply();
        } catch (error) {
          console.error('[skin-studio] restore failed', error);
        }

        // The Host copy outlives the page origin (the Desktop port changes on
        // every launch), so adopt it when it is newer than the local cache.
        loadHostState()
          .then((remote) => {
            if (!remote) {
              syncHost(store.state, true);
              return;
            }
            const hasContent = !!remote.image || remote.skinId !== 'default';
            if (hasContent && remote.updatedAt > store.state.updatedAt) {
              store.adopt(remote);
              controller.apply();
            } else {
              syncHost(store.state, true);
            }
          })
          .catch(() => {});

        /** Visual framing panel: drag the picture inside a preview of the surface. */
        function openAdjustPanel(key, selector, dataUrl, rect, initial) {
          const image = new Image();
          image.src = dataUrl;

          const boxW = 360;
          const rawAspect = rect && rect.width > 4 && rect.height > 4 ? rect.width / rect.height : 16 / 9;
          const aspect = Math.min(3.2, Math.max(0.6, rawAspect));
          const boxH = Math.max(90, Math.round(boxW / aspect));

          const framing = initial && typeof initial === 'object' ? initial : {};
          let zoom = typeof framing.zoom === 'number' ? framing.zoom : 100;
          let x = typeof framing.x === 'number' ? framing.x : 50;
          let y = typeof framing.y === 'number' ? framing.y : 50;

          const coverZoom = () => {
            if (!image.naturalWidth || !image.naturalHeight) return 100;
            const scale = Math.max(boxW / image.naturalWidth, boxH / image.naturalHeight);
            return Math.max(100, Math.ceil(scale * 100));
          };

          const panel = document.createElement('div');
          panel.className = 'dsss-adjust';
          const card = document.createElement('div');
          card.className = 'dsss-adjust-card';
          const title = document.createElement('div');
          title.className = 'dsss-adjust-title';
          title.textContent = t('adjustTitle');

          const box = document.createElement('div');
          box.className = 'dsss-adjust-box';
          box.style.width = boxW + 'px';
          box.style.height = boxH + 'px';
          box.style.backgroundImage = 'url("' + dataUrl + '")';

          const render = () => {
            box.style.backgroundSize = zoom + '% auto';
            box.style.backgroundPosition = x + '% ' + y + '%';
          };

          const zoomRow = document.createElement('label');
          zoomRow.className = 'dsss-adjust-row';
          const zoomLabel = document.createElement('span');
          zoomLabel.textContent = t('adjustZoom');
          const zoomInput = document.createElement('input');
          zoomInput.type = 'range';
          zoomInput.min = '100';
          zoomInput.max = '300';
          zoomInput.step = '1';
          zoomInput.value = '100';
          zoomInput.addEventListener('input', () => {
            zoom = Number(zoomInput.value);
            render();
          });

          const syncZoom = () => {
            const min = coverZoom();
            zoomInput.min = String(min);
            if (zoom < min) zoom = min;
            zoomInput.value = String(zoom);
            render();
          };
          image.addEventListener('load', syncZoom);

          let dragging = false;
          let lastX = 0;
          let lastY = 0;
          box.addEventListener('pointerdown', (event) => {
            dragging = true;
            lastX = event.clientX;
            lastY = event.clientY;
            if (box.setPointerCapture) box.setPointerCapture(event.pointerId);
          });
          box.addEventListener('pointermove', (event) => {
            if (!dragging) return;
            const dx = event.clientX - lastX;
            const dy = event.clientY - lastY;
            lastX = event.clientX;
            lastY = event.clientY;
            const renderedW = (boxW * zoom) / 100;
            const ratio = image.naturalWidth ? image.naturalHeight / image.naturalWidth : 1;
            const renderedH = renderedW * ratio;
            const overflowX = renderedW - boxW;
            const overflowY = renderedH - boxH;
            if (overflowX > 2) x = Math.max(0, Math.min(100, x - (dx / overflowX) * 100));
            if (overflowY > 2) y = Math.max(0, Math.min(100, y - (dy / overflowY) * 100));
            render();
          });
          const stopDrag = () => {
            dragging = false;
          };
          box.addEventListener('pointerup', stopDrag);
          box.addEventListener('pointercancel', stopDrag);

          const actions = document.createElement('div');
          actions.className = 'dsss-adjust-actions';
          const cancel = document.createElement('button');
          cancel.type = 'button';
          cancel.className = 'dsss-btn';
          cancel.textContent = t('adjustCancel');
          const confirm = document.createElement('button');
          confirm.type = 'button';
          confirm.className = 'dsss-btn';
          confirm.setAttribute('data-primary', 'true');
          confirm.textContent = t('adjustOk');

          const close = () => {
            if (panel.parentNode) panel.parentNode.removeChild(panel);
            window.removeEventListener('keydown', onKey, true);
          };
          const onKey = (event) => {
            if (event.key === 'Escape') {
              event.stopPropagation();
              close();
            }
          };
          cancel.addEventListener('click', close);
          confirm.addEventListener('click', () => {
            controller.setSurface(key, selector, dataUrl, { x, y, zoom });
            close();
          });
          panel.addEventListener('pointerdown', (event) => {
            if (event.target === panel) close();
          });
          window.addEventListener('keydown', onKey, true);

          zoomRow.appendChild(zoomLabel);
          zoomRow.appendChild(zoomInput);
          actions.appendChild(cancel);
          actions.appendChild(confirm);
          card.appendChild(title);
          card.appendChild(box);
          card.appendChild(zoomRow);
          card.appendChild(actions);
          panel.appendChild(card);
          document.body.appendChild(panel);
          syncZoom();
        }

        // Click-to-pick: the settings panel closes first (it is a modal), the next
        // click on the page is captured, described as a selector, and then a file
        // dialog picks the wallpaper for it.
        const picker = {          active: null,
          hint: null,
          start(key, hintText) {
            picker.stop();
            picker.active = key;
            const hint = document.createElement('div');
            hint.className = 'dsss-pick-hint';
            hint.textContent = hintText;
            document.body.appendChild(hint);
            picker.hint = hint;
          },
          stop() {
            picker.active = null;
            if (picker.hint && picker.hint.parentNode) picker.hint.parentNode.removeChild(picker.hint);
            picker.hint = null;
          },
          chooseImage(key, selector, rect) {
            const input = document.createElement('input');
            input.type = 'file';
            input.accept = 'image/*';
            input.style.display = 'none';
            document.body.appendChild(input);
            input.addEventListener('change', () => {
              const file = input.files && input.files[0];
              if (input.parentNode) input.parentNode.removeChild(input);
              if (!file) return;
              readImageFile(file)
                .then((dataUrl) => openAdjustPanel(key, selector, dataUrl, rect))
                .catch(() => {});
            });
            input.click();
          },
        };
        ctx.effect(() => {
          const onPick = (event) => {
            if (!picker.active) return;
            event.preventDefault();
            event.stopPropagation();
            const key = picker.active;
            const target = event.target;
            const selector = describeTarget(target);
            const rect = target && target.getBoundingClientRect ? target.getBoundingClientRect() : null;
            picker.stop();
            if (selector) picker.chooseImage(key, selector, rect);
          };
          const onKey = (event) => {
            if (picker.active && event.key === 'Escape') picker.stop();
          };
          window.addEventListener('pointerdown', onPick, true);
          window.addEventListener('keydown', onKey, true);
          return () => {
            window.removeEventListener('pointerdown', onPick, true);
            window.removeEventListener('keydown', onKey, true);
            picker.stop();
          };
        }, 'skin-studio surface picker');

        ctx.slots.inject('settings.section', () =>
          ctx.slots.register(
            {
              name: 'settings.section',
              id: 'skin-studio',
              order: 30,
              label: () => t('title'),
            },
            createSkinSection({ t, actions: controller, schemeOf: controller.schemeOf, picker }),
          ),
        );

        ctx.slots.inject('shell.overlay', () =>
          ctx.slots.register(
            {
              name: 'shell.overlay',
              id: 'skin-studio-fish',
              order: 1000,
            },
            FishLayer,
          ),
        );

        ctx.slots.inject('shell.overlay', () =>
          ctx.slots.register(
            {
              name: 'shell.overlay',
              id: 'skin-studio-parallax',
              order: 998,
            },
            WallpaperLayer,
          ),
        );

        ctx.slots.inject('settings.section.icon', () =>
          ctx.slots.register(
            {
              name: 'settings.section.icon',
              id: 'skin-studio',
              order: 30,
            },
            SkinIcon,
          ),
        );
      },
    };
  },
});
