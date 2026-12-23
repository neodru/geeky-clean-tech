// The homepage's one script entry. The page's scripts used to be loaded one component at a time, which meant a
// request per component before the page settled; one entry lets the build bundle them together.
// Order follows the page, top to bottom.
import './nav';
import './house';
import './cart';
import './services';
import './scam';
import './checkup';
import './pricing';
import './ticket';
