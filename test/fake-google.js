// A tiny stand-in for Google Maps, used only by test/e2e.cjs.
(() => {
  const on = (o, f) => { (o.f ||= []).push(f); };
  class LL { constructor(a, b) { this.a = a; this.b = b; } lat() { return this.a; } lng() { return this.b; } }
  class Map {
    constructor(el) { el.style.background = '#dfe8d8'; this.el = el; el.addEventListener('click', () => (this.f || []).forEach(f => f({ latLng: new LL(61.5, 26) }))); if (window.fakeBad) setTimeout(() => window.gm_authFailure()); }
    addListener(n, f) { on(this, f); } fitBounds() {}
  }
  class Pano {
    constructor(el, o) { el.innerHTML = '<div style="position:absolute;inset:0;z-index:1000000;background:#b9d4e8"></div>'; el.style.position = 'relative'; // Google stacks its layers this high
      this.pov = o.pov; this.pano = o.pano; window.fakePano = this; if (o.addressControl !== false || o.showRoadLabels !== false) throw Error('would show the answer'); }
    setPano(p) { this.pano = p; } setPov(p) { this.pov = p; } getPov() { return this.pov; } getPano() { return this.pano; } getPosition() { return new LL(60, 25); }
    getLinks() { return [{ pano: this.pano + '+', heading: 90 }, { pano: this.pano + '-', heading: 270 }]; }
  }
  class Service { async getPanorama({ location: l }) { return { data: { location: { pano: 'p' + Math.random(), latLng: new LL(l.lat, l.lng) }, copyright: '© Google', links: [{ heading: 90 }] } }; } }
  class Thing { setMap() {} } class Plain {} class Bounds { extend() {} }
  window.google = { maps: { Map, StreetViewPanorama: Pano, StreetViewService: Service, Marker: Thing, Polyline: Thing, Size: Plain, Point: Plain, LatLngBounds: Bounds } };
  setTimeout(() => window.googleReady());
})();
