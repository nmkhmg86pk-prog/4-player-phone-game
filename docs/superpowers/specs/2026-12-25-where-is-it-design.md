# Where Is It?: design

**The one idea:** look around in Street View on the TV, drop your pin on the map on your phone, closest wins.

The first version used still photos. They felt random (barns, forest lakes), so it now uses Google Street View.

- Eight places per game. Four are always in the areas of Hankasalmi, Pieksamäki, Tapa and Maaritsa, one each. Four are other towns in Finland and Estonia, unseen ones first. The exact street is picked at random each time.
- Anyone can turn the view or walk (about 60 m a time, 12 walks per place) from their phone. The view on the TV is shared.
- 1000 points within 1 km, about half at 100 km, almost none past 600 km. 90 seconds per place, less when everyone locks in.

## Google's rules

- Street View pictures may not be saved, and may not be shown with another company's map. So everything loads live and the pin map is a Google map.
- The logo and credits along the bottom must stay visible.
- It needs a key with billing on. The TV page asks for it once and keeps it on that device; phones get it from the TV. It is never in this repository. The key should only be allowed on this website and for the Maps JavaScript API.
- Google gives 5000 Street View pictures a month for free. The game counts every picture on this device and starts no new game past 4000. One game uses at most 104.
