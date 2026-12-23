// The homepage's one script entry. The page's scripts used to be loaded one component at a time, which meant a
// request per component before the page settled; one entry lets the build bundle them together.
// The ticket comes first, so a bug in any of the scripts below cannot stop the page's main job (sending a request)
// from starting. Then the rest, top to bottom.
import './ticket';
import './nav';
import './house';
import './cart';
import './services';
import './scam';
import './checkup';
import './pricing';
