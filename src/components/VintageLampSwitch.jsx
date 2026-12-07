import { useEffect, useRef, useState } from 'react';

/** A small, keyboard-accessible pendant lamp that physically pulls to change the site lighting. */
export function VintageLampSwitch({ theme, onToggle }) {
  const [pulled, setPulled] = useState(false);
  const [dragging, setDragging] = useState(false);
  const pointerStart = useRef(null);
  const suppressClick = useRef(false);
  const timer = useRef(0);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  function animatePull() {
    onToggle();
    setPulled(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setPulled(false), 780);
  }

  function startPull(event) {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    pointerStart.current = event.clientY;
    suppressClick.current = false;
    setDragging(true);
    event.currentTarget.setPointerCapture?.(event.pointerId);
  }

  function movePull(event) {
    if (pointerStart.current == null) return;
    const distance = event.clientY - pointerStart.current;
    setPulled(distance > 2);
  }

  function endPull(event) {
    if (pointerStart.current == null) return;
    const distance = event.clientY - pointerStart.current;
    const wasPull = distance >= 9;
    pointerStart.current = null;
    setDragging(false);
    if (wasPull) {
      suppressClick.current = true;
      animatePull();
    } else {
      setPulled(false);
    }
  }

  function clickPull() {
    // Pointer drags toggle on pointerup. Click remains the accessible keyboard/tap activation.
    if (suppressClick.current) {
      suppressClick.current = false;
      return;
    }
    animatePull();
  }

  return <div className={`vintage-lamp${theme === 'light' ? ' is-lit' : ''}${pulled ? ' is-pulled' : ''}${dragging ? ' is-dragging' : ''}`}>
    <svg className="lamp-art" viewBox="0 0 640 1120" role="img" aria-label="Vintage brass pendant lamp with pull cord">
      <defs>
        <radialGradient id="lampAmbient" cx="50%" cy="23%" r="55%"><stop offset="0" stopColor="#FFD98A" stopOpacity=".42"/><stop offset=".38" stopColor="#F5B94E" stopOpacity=".16"/><stop offset="1" stopColor="#F5B94E" stopOpacity="0"/></radialGradient>
        <radialGradient id="lampBulbGlow" cx="50%" cy="50%" r="50%"><stop offset="0" stopColor="#FFF6C7"/><stop offset=".2" stopColor="#FFE58D" stopOpacity=".88"/><stop offset=".56" stopColor="#FFC85B" stopOpacity=".32"/><stop offset="1" stopColor="#FFC85B" stopOpacity="0"/></radialGradient>
        <linearGradient id="lampWire" x1="315" y1="0" x2="327" y2="0" gradientUnits="userSpaceOnUse"><stop stopColor="#6D5127"/><stop offset=".28" stopColor="#E7C77F"/><stop offset=".52" stopColor="#FFF0B8"/><stop offset=".78" stopColor="#A47B3C"/><stop offset="1" stopColor="#5E4727"/></linearGradient>
        <linearGradient id="lampBrass" x1="235" y1="180" x2="418" y2="292" gradientUnits="userSpaceOnUse"><stop stopColor="#6E5229"/><stop offset=".18" stopColor="#C5A15D"/><stop offset=".38" stopColor="#F8E0A0"/><stop offset=".55" stopColor="#B18A49"/><stop offset=".76" stopColor="#E7C779"/><stop offset="1" stopColor="#70532A"/></linearGradient>
        <linearGradient id="lampShadeInner" x1="270" y1="245" x2="370" y2="286" gradientUnits="userSpaceOnUse"><stop stopColor="#FFF0B8" stopOpacity=".12"/><stop offset=".5" stopColor="#FFF6D7" stopOpacity=".72"/><stop offset="1" stopColor="#8B672F" stopOpacity=".1"/></linearGradient>
        <linearGradient id="lampHandle" x1="308" y1="1000" x2="337" y2="1000" gradientUnits="userSpaceOnUse"><stop stopColor="#74552A"/><stop offset=".32" stopColor="#D7B66F"/><stop offset=".55" stopColor="#FFF0B9"/><stop offset=".78" stopColor="#B28A49"/><stop offset="1" stopColor="#604722"/></linearGradient>
        <filter id="lampSoftGlow" x="40" y="70" width="560" height="530" colorInterpolationFilters="sRGB" filterUnits="userSpaceOnUse"><feGaussianBlur stdDeviation="34"/></filter>
        <filter id="lampBulbBlur" x="205" y="260" width="230" height="210" colorInterpolationFilters="sRGB" filterUnits="userSpaceOnUse"><feGaussianBlur stdDeviation="23"/></filter>
        <filter id="lampShadow" x="190" y="155" width="280" height="230" colorInterpolationFilters="sRGB" filterUnits="userSpaceOnUse"><feGaussianBlur stdDeviation="12"/></filter>
      </defs>
      <ellipse className="lamp-ambient" cx="320" cy="330" rx="275" ry="255" fill="url(#lampAmbient)" filter="url(#lampSoftGlow)"/>
      <path d="M320 0V171" stroke="#3E3322" strokeWidth="5" opacity=".5"/><path d="M320 0V171" stroke="url(#lampWire)" strokeWidth="2.8"/>
      <path d="M314 168H326V184H314z" fill="url(#lampBrass)" stroke="#8D6A35" strokeWidth="1.5"/>
      <ellipse cx="320" cy="191" rx="42" ry="10" fill="#17130D" opacity=".4" filter="url(#lampShadow)"/>
      <g className="lamp-shade-art">
        <path d="M274 188C279 176 293 169 320 169C347 169 361 176 366 188L410 257C414 264 408 274 398 278C355 294 285 294 242 278C232 274 226 264 230 257L274 188Z" fill="url(#lampBrass)" stroke="#F1D99C" strokeOpacity=".75" strokeWidth="2.5"/>
        <path d="M276 190C285 183 300 179 320 179C340 179 355 183 364 190L398 253C355 269 285 269 242 253L276 190Z" fill="url(#lampShadeInner)" opacity=".8"/>
        <path d="M230 258C276 278 364 278 410 258" stroke="#F8E5B4" strokeWidth="4" strokeLinecap="round" opacity=".9"/>
        <path d="M245 269C288 283 352 283 395 269" stroke="#5D4524" strokeWidth="3" opacity=".55"/>
      </g>
      <ellipse className="lamp-bulb-bloom" cx="320" cy="304" rx="122" ry="86" fill="#FFC85B" opacity=".48" filter="url(#lampBulbBlur)"/>
      <g className="lamp-bulb-art">
        <path d="M296 279C296 263 307 251 320 251C333 251 344 263 344 279V294C344 307 337 318 331 327H309C303 318 296 307 296 294V279Z" fill="#FFF2B9" stroke="#E9C66F" strokeWidth="2"/>
        <path d="M307 326H333V339H307z" fill="url(#lampBrass)"/><path d="M312 339V347M328 339V347" stroke="#A27B3C" strokeWidth="2"/>
      </g>
      <g className="lamp-cord-art"><path d="M320 347V1020" stroke="#44351F" strokeWidth="4" opacity=".55"/><path d="M320 347V1020" stroke="url(#lampWire)" strokeWidth="2"/><path d="M320 347V1020" stroke="#FFF0B8" strokeWidth=".6" opacity=".8"/></g>
      <g className="lamp-handle-art"><rect x="303" y="1004" width="34" height="78" rx="15" fill="#4A391F" opacity=".28" filter="url(#lampShadow)"/><rect x="307" y="986" width="26" height="77" rx="12" fill="url(#lampHandle)" stroke="#E8CF94" strokeWidth="2"/><path d="M312 994V1054" stroke="#FFF1C3" strokeWidth="2" strokeLinecap="round" opacity=".7"/><path d="M328 994V1054" stroke="#72552C" strokeWidth="1.5" strokeLinecap="round" opacity=".8"/><ellipse cx="320" cy="1024" rx="8" ry="29" fill="#FFF0B8" opacity=".12"/></g>
    </svg>
    <button className="lamp-pull" type="button" onClick={clickPull} onPointerDown={startPull} onPointerMove={movePull} onPointerUp={endPull} onPointerCancel={endPull} aria-pressed={theme === 'light'} aria-label={`Pull the lamp cord to turn ${theme === 'dark' ? 'warm light' : 'dark'} mode on`} title="Pull the lamp cord to change the site lighting"><span className="sr-only">Toggle warm light theme</span></button>
  </div>;
}
