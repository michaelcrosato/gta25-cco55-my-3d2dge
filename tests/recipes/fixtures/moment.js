// The moment recipe's fixture (docs/CONTENT-GUIDE.md, "A 52in1 moment"): one new file under src/game/moments/, its
// stretch's file imported first, defMoment with the stretch's stage and level.
import { defMoment } from '../../motor/index.js';
import '../activities/job-crop-duster.js';

defMoment('duster-sixteen', { verb: 'fly', seconds: 38, goal: 'Fly the Duster through all sixteen rings', from: ['job_crop_duster', 'dust', 2],
  setup: m => { m.time(12); m.weather('clear'); } });
