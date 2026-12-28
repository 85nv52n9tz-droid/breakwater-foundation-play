// Local reference cards only: data is static; controls never read or write gameplay.
const card=(intro,actions)=>({intro,actions});
const action=(name,label,text)=>({name,label,text});
export const INSPECTIONS=Object.freeze({
 shield:card('Redwing inspection display.',[
  action('Shield status','Shield housing','Inspect the outer field collar and the seated inspection contacts.'),
  action('Bay details','Shield bay','The example service notes flag the seam nearest the canopy.'),
 ]),
 hull:card('Redwing inspection display.',[
  action('Panel condition','Hull panel','The service card highlights the belly panels and access catches.'),
  action('Service notes','Workshop notes','Look for the three recessed contact pads along the apron.'),
 ]),
 drive:card('Redwing inspection display.',[
  action('Drive status','Drive housing','The service display identifies the main drive casing and cooling collar.'),
  action('Cooling details','Cooling loop','The fictional test readout traces the return channel to the rear assembly.'),
 ]),
 charger:card('Inspect the four cells and their clamp fittings.',[
  action('Cell status','Cell status','Four seated cells. The green lamps indicate aligned contacts.'),
  action('Clamp details','Clamp fittings','The protective rails hold each cell against the lower locating ring. This is a visual fit check.'),
 ]),
 payload:card('Inspect the loading sockets below the two optical heads.',[
  action('Scanner trace','Scanner trace','The probe carriage spans two horizontal guide rails.'),
  action('Bay details','Module seating','The sockets seat individual cartridges on the sliding tray.'),
 ]),
 relay:card('Inspect the receiver stack and the small status lights on each shelf.',[
  action('Receiver status','Receiver stack','The shelf lights mark the receiver stack’s idle cycle.'),
  action('Cable routing','Local cable path','Bundled leads run from the stacked receivers to the right-hand patch rail.'),
 ]),
 fab:card('Inspect the tooling and the short-stroke actuator above the work bed.',[
  action('Tool position','Stopped tooling','The tool head rests over the centre of the work bed.'),
  action('Work bed','Work bed','The rollers feed the central work opening between two guards.'),
 ]),
 frontier:card('The left display shows the workshop’s fictional route sketch.',[
  action('Approach route','Approach route','The demonstration route rises from the lower-left marker, passes the bend and finishes at the far marker.'),
  action('Read landmarks','Route landmarks','The trace shows four intermediate points between the outer corridor and the hub.'),
 ]),
 systems:card('The centre display shows four linked diagnostic channels.',[
  action('Channel status','Four channels','The four gauges run from return to output.'),
  action('Bus details','Local status bus','The four bars at the right correspond to the channel gauges.'),
 ]),
 diagnostics:card('The right display combines three waveform traces with four channel bars.',[
  action('Waveform','Waveform','The amber plots are reference traces.'),
  action('Status rows','Readout rows','Four status rows sit beside the traces.'),
 ]),
});
