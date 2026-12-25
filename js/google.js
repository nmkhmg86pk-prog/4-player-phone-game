// Google Maps and Street View. Google's terms: load everything live, keep its logo and
// credits uncovered, and never show Street View together with another company's map.
const INK = '#43304f';
let loading = null, refused = false;
const onRefuse = new Set();

// Loads Google's code once per page. onBad runs if Google does not accept the key.
export function loadGoogle(key, onBad) {
  if (onBad) { onRefuse.add(onBad); if (refused) onBad(); }
  return loading ||= new Promise((ok, no) => {
    window.gm_authFailure = () => { refused = true; onRefuse.forEach(f => f()); };
    window.googleReady = () => ok(window.google.maps);
    const s = document.createElement('script');
    s.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(key)}&v=weekly&loading=async&language=en&callback=googleReady`;
    s.onerror = () => { loading = null; s.remove(); no(Error('offline')); };
    document.head.append(s);
  });
}

// A map that can show pins. One is made per page and moved from screen to screen, because
// Google counts every new map.
export class PinMap {
  constructor(maps, onPin) {
    this.maps = maps;
    this.el = Object.assign(document.createElement('div'), { className: 'gmap' });
    this.map = new maps.Map(this.el, { center: { lat: 61.8, lng: 26 }, zoom: 5, disableDefaultUI: true, zoomControl: !!onPin, clickableIcons: false, gestureHandling: 'greedy', keyboardShortcuts: false, minZoom: 3 });
    this.map.addListener('click', e => onPin?.(e.latLng.lat(), e.latLng.lng()));
    this.things = [];
    // Google only checks the key once a map is really on the page, so start it out of sight.
    const wait = Object.assign(document.createElement('div'), { className: 'offstage' });
    wait.append(this.el);
    document.body.append(wait);
  }
  // Finland and Estonia
  home() { this.map.fitBounds({ south: 57.6, north: 66.2, west: 21, east: 31 }, 0); }
  // pins: [{lat, lon, color, text, answer}]; size scales them for the TV
  show(pins, size = 1) {
    this.things.forEach(t => t.setMap(null));
    const { maps, map } = this, at = p => ({ lat: p.lat, lng: p.lon }), answer = pins.find(p => p.answer);
    this.things = pins.map(p => {
      const w = (p.answer ? 40 : 34) * size, h = w * 1.3;
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 52" width="${w}" height="${h}"><path d="M20 50Q3 30 3 19a17 17 0 0 1 34 0Q37 30 20 50z" fill="${p.color}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/></svg>`;
      return new maps.Marker({ map, position: at(p), clickable: false, zIndex: p.answer ? 9 : 1, icon: { url: 'data:image/svg+xml,' + encodeURIComponent(svg), scaledSize: new maps.Size(w, h), anchor: new maps.Point(w / 2, h * .96), labelOrigin: new maps.Point(w / 2, h * .4) }, label: { text: p.text, color: p.answer ? '#fff' : INK, fontWeight: '800', fontSize: `${Math.round(17 * size)}px`, fontFamily: 'Grandstander, sans-serif' } });
    });
    if (answer) for (const p of pins) if (!p.answer) this.things.push(new maps.Polyline({ map, path: [at(p), at(answer)], clickable: false, strokeColor: INK, strokeWeight: 3 * size, strokeOpacity: .8 }));
  }
  fit(pins, pad) {
    const b = new this.maps.LatLngBounds();
    for (const p of pins) { b.extend({ lat: p.lat - .04, lng: p.lon - .08 }); b.extend({ lat: p.lat + .04, lng: p.lon + .08 }); }
    this.map.fitBounds(b, pad);
  }
}

// The street everyone looks around in. spend() runs for every picture Google may count.
export class Street {
  constructor(maps, spend) {
    this.maps = maps; this.spend = spend; this.first = ''; this.goal = 0;
    this.el = Object.assign(document.createElement('div'), { className: 'gstreet' });
    this.service = new maps.StreetViewService();
  }
  // The nearest Google street picture to this point, or null.
  async find({ lat, lon }, radius) {
    try {
      const { data } = await this.service.getPanorama({ location: { lat, lng: lon }, radius, sources: ['google', 'outdoor'] });
      const { location: at, links = [], copyright = '' } = data;
      if (!links.length || !copyright.includes('Google')) return null;
      return { pano: at.pano, lat: at.latLng.lat(), lon: at.latLng.lng(), heading: links[Math.floor(Math.random() * links.length)].heading };
    } catch { return null; }
  }
  // Does nothing if this place is already showing, however far everyone has walked.
  show(pano, heading) {
    if (pano === this.first) return;
    this.first = pano; this.goal = heading;
    this.spend();
    const pov = { heading, pitch: 2 };
    if (this.view) { this.view.setPano(pano); this.view.setPov(pov); return; }
    // No address, street names or links: they would give the answer away.
    this.view = new this.maps.StreetViewPanorama(this.el, { pano, pov, zoom: 0, addressControl: false, showRoadLabels: false, linksControl: false, clickToGo: false, panControl: false, zoomControl: false, fullscreenControl: false, enableCloseButton: false, motionTracking: false, motionTrackingControl: false, imageDateControl: false });
  }
  turn(by) {
    if (!this.view) return;
    if (!this.turning) this.goal = this.view.getPov().heading; // someone may have dragged it
    this.goal += by;
    if (this.turning) return;
    this.turning = true;
    const step = () => {
      const pov = this.view.getPov(), gap = ((this.goal - pov.heading) % 360 + 540) % 360 - 180;
      if (Math.abs(gap) < .6) { this.turning = false; return; }
      this.view.setPov({ ...pov, heading: pov.heading + gap * .14 });
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  // About 60 metres on in the direction faced, or the next picture along the road.
  // False when the road does not go that way.
  async walk() {
    if (!this.view || this.walking) return false;
    this.walking = true;
    const h = this.view.getPov().heading, r = h * Math.PI / 180, was = this.view.getPano(), at = this.view.getPosition();
    let next = null;
    if (at) {
      const lat = at.lat() + 60 * Math.cos(r) / 111200, lon = at.lng() + 60 * Math.sin(r) / (111200 * Math.cos(at.lat() * Math.PI / 180));
      next = (await this.find({ lat, lon }, 30))?.pano;
    }
    if (!next || next === was) {
      const off = l => Math.abs(((l.heading - h) % 360 + 540) % 360 - 180);
      next = (this.view.getLinks() || []).filter(l => l && off(l) < 75).sort((a, b) => off(a) - off(b))[0]?.pano;
    }
    this.walking = false;
    if (!next || this.view.getPano() !== was) return false; // a new round may have started meanwhile
    this.spend();
    this.view.setPano(next);
    return true;
  }
}
