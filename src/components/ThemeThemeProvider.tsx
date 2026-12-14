import Script from 'next/script';

/**
 * Applies the persisted dual-tone theme before first paint to prevent flash.
 * Defaults to 'dark' (Crimson Charcoal: #29252B / #F01820 / #D3D3D3).
 */
const STORAGE_THEME_KEY = 'bakastream-theme-v12';
const LEGACY_V11 = 'bakastream-theme-v11';
const LEGACY_V10 = 'bakastream-theme-v10';
const LEGACY_V9 = 'bakastream-theme-v9';

export default function ThemeThemeProvider() {
  const code = `(function(){try{
    var v=['dark','obsidian','champagne'];
    var map={dark:'dark',light:'dark',midnight:'dark',cyberpunk:'obsidian',solo:'obsidian',emerald:'obsidian',obsidian:'obsidian',solar:'champagne',champagne:'champagne'};
    var t=localStorage.getItem('${STORAGE_THEME_KEY}')||localStorage.getItem('${LEGACY_V11}')||localStorage.getItem('${LEGACY_V10}')||localStorage.getItem('${LEGACY_V9}')||'dark';
    t=map[t]||t;
    if(v.indexOf(t)===-1){t='dark';}
    document.documentElement.setAttribute('data-theme',t);
    document.documentElement.removeAttribute('data-mode');
  }catch(e){
    document.documentElement.setAttribute('data-theme','dark');
  }})();`;

  return (
    <Script
      id="bakastream-theme-init"
      strategy="beforeInteractive"
      dangerouslySetInnerHTML={{ __html: code }}
    />
  );
}
