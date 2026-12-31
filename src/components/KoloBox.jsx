import React from 'react';
export default function KoloBox({ state = 'idle', compact = false }) {
  return <div className={`kolo-stage ${compact ? 'compact' : ''} ${state}`}>
    <div className="halo halo-one" /><div className="halo halo-two" />
    <div className="coin coin-one">₦</div><div className="coin coin-two">₦</div>
    <div className="kolo-shadow" />
    <div className="kolo-box">
      <div className="kolo-lid"><span className="coin-slot" /></div>
      <div className="kolo-front">
        <div className="pattern pattern-top">◇ · ◈ · ◇ · ◈ · ◇</div>
        <div className="kolo-emblem">K</div>
        <div className="kolo-word">KOLO</div>
        <div className="pattern pattern-bottom">◈ · ◇ · ◈ · ◇ · ◈</div>
      </div>
      <div className="kolo-side" />
    </div>
    <div className="spark spark-a">✦</div><div className="spark spark-b">✧</div>
  </div>;
}
