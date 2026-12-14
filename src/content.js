// Public copy grounded in the owner's brief and the sources recorded in docs/.
// Project-level production roles remain separate from OpenVL co-founder credits.
export const profile = {
  name: 'Karim Yehia', wordmark: 'karim', title: 'A world of memory.',
  introduction: 'Digital documentation is the thread through my practice: capturing, interpreting, reconstructing, and sharing places and memories.',
  bio: 'I’m a curator, researcher, and co-founder of OpenVL with Adam Gera. My practice connects the documentation of Palestinian architectural heritage with research, public access, and the ways people encounter cultural material.',
  philosophy: 'Documentation is a form of cultural responsibility. A digital record can become evidence, a reconstruction, an exhibition, or an encounter with a place remembered. Each form asks what we preserve, how we interpret it, and who can access it.',
  interview: 'https://2and3dmagazine.rijksmuseum.nl/2026/2and3d-photography-2026#Karim-Yehia',
  portrait: `${import.meta.env.BASE_URL}media/profile/karim-yehia-openvl.jpg`, email: '',
  links: [
    {label:'My LinkedIn',url:'https://www.linkedin.com/in/kareemyah/'},
    {label:'OpenVL',url:'https://www.open-vl.com/'},
    {label:'OpenVL on LinkedIn',url:'https://www.linkedin.com/company/openvl'},
  ],
};

export const practiceAreas = [
  {id:'documentation',title:'Digital Documentation & Reconstruction',shortTitle:'Documentation',kicker:'01 / RECORD & RECONSTRUCT',description:'From spatial capture and archival images to digital models. A practice of recording what remains, interpreting evidence, and making places accessible.'},
  {id:'curation',title:'Curation & Museology',shortTitle:'Curation & Museology',kicker:'02 / INTERPRET & ENCOUNTER',description:'Research becomes a public encounter through exhibitions, physical models, publications, and immersive environments.'},
  {id:'artworks',title:'Selected Artworks',shortTitle:'Selected Artworks',kicker:'03 / EXPERIMENT & EXPRESS',description:'A space for individual artistic work and experiments in image, material, and movement. The selection is taking shape.'},
];

const story = {label:'OpenVL — project narrative & credits',url:'https://story.open-vl.com/'};
const interview = {label:'Rijksmuseum — interview with Karim Yehia',url:profile.interview};
const openvlRole = 'Co-founder of OpenVL with Adam Gera. The project methods and outputs presented here are credited to OpenVL and its collaborators.';
const mediaPath = name => `${import.meta.env.BASE_URL}media/${name}`;

export const projects = [
  {
    slug:'lifta',number:'01',title:'Lifta',area:'documentation',kind:'case',statusLabel:'Flagship project',
    cover:mediaPath('lifta/lifta-landscape.webp'),coverAlt:'Stone houses among the terraces and vegetation of Lifta',
    journey:[
      {src:mediaPath('lifta/lifta-landscape.webp'),title:'A place that remains',alt:'Stone houses among the terraces and vegetation of Lifta',caption:'Stone, terraces, and vegetation. A surviving place, recorded in OpenVL’s field imagery.'},
      {src:mediaPath('lifta/lifta-scanning.webp'),title:'The act of recording',alt:'A laser scanner beside surviving stone architecture in Lifta',caption:'Laser scanning among the stone buildings. Looking closely becomes a way of preserving a record.'},
      {src:mediaPath('lifta/lifta-facade-standing.webp'),title:'A facade, held in time',alt:'The standing Lifta facade from OpenVL’s photographic comparison',caption:'The standing facade in OpenVL’s photographic comparison. The capture date is not supplied.'},
      {src:mediaPath('lifta/lifta-facade-loss.webp'),title:'What the record holds',alt:'The same Lifta facade after partial collapse, from the same photographic comparison',caption:'The second state of that same comparison: a partially collapsed facade. A record can outlast what it records.'},
    ],
    summary:'A record of architecture that remains. Spatial documentation becomes an invitation to look, study, and preserve.',
    context:'Lifta, Jerusalem, was an early site in OpenVL’s development of a documentation workflow. The initiative’s account describes recording 300 m² using LiDAR and aerial photogrammetry.',
    contribution:openvlRole,
    method:'Laser measurements and overlapping aerial photographs informed the spatial record. Surveyors, engineers, and architectural offices supported the work with scanning services.',
    result:'Move through eight buildings in Lifta, then open their plans and sections to see how the rooms, stairways and vaulted spaces fit together.',
    location:'Lifta, Jerusalem',
    collaborators:['OpenVL','Surveyors, engineers, and architectural offices'],
    sources:[story,{label:'OpenVL — archive links',url:'https://linktr.ee/OpenVL'},
      {label:'OpenVL — Lifta on Nira',url:'https://openvl.nira.app/a/zAANKHONT7yhUbLhQpMHwQ/1'}],
    modelViewer:{label:'Open 3D viewer',note:'Choose Drawings for the full set of plans, elevations and sections. Select a marker on a building to open its sections.'},
    steps:[
      {title:'Capture',text:'LiDAR and aerial photogrammetry record the building’s shape and surface. OpenVL describes 300 m² documented at Lifta.'},
      {title:'Process',text:'Spatial data is aligned, optimised, and preserved as part of the documentation workflow.'},
      {title:'Share',text:'A model and its site resources open the record to exploration, architectural research, and preservation.'},
    ],
  },
  {
    slug:'archival-reconstruction',number:'02',title:'Reconstructing absence',area:'documentation',kind:'film',
    summary:'Reading old images for spatial structure. A film study of a building reconstructed through archival evidence.',
    context:'This study begins with collected archival imagery and the question of how a building can be understood in three dimensions.',
    contribution:'The project team collected archival imagery, inferred the building’s structure, and used digital technologies to produce a 3D model, as described by Karim.',
    method:'Archival imagery, spatial interpretation, and digital reconstruction. The exact software and underlying model are not represented by this film excerpt.',
    result:'A four-second reconstruction film, presented with an artistic particle interpretation of one frame.',
    dateLabel:'Reconstruction study',location:'Site identification forthcoming',collaborators:[],sources:[],
    cover:`${import.meta.env.BASE_URL}media/memory/recreation-poster.webp`,steps:[],
  },
  {
    slug:'visualising-saffuriya',number:'03',title:'Visualising Saffuriya',area:'curation',kind:'case',
    cover:mediaPath('projects/saffuriya-conversation.webp'),coverAlt:'Visitors encountering historical imagery in the Visualising Saffuriya exhibition',
    gallery:[{src:mediaPath('projects/saffuriya-conversation.webp'),alt:'Visitors discussing an annotated historical photograph of Saffuriya',caption:'Source imagery becomes a public encounter. Visualising Saffuriya — OpenVL.'},{src:mediaPath('projects/saffuriya-gallery.webp'),alt:'Visitors among archival displays in the vaulted Belqees Gallery',caption:'Belqees Gallery, Nazareth. Exhibition presented 23 May–25 July 2026. Images: OpenVL’s official presentation.'}],
    summary:'Research carried through a village reconstruction, a physical model, a publication, and an exhibition.',
    context:'People from Saffuriya approached OpenVL to research and reconstruct their village. The official account describes two years of architectural research drawing on historical maps, photographs, documents, and recorded memories.',
    contribution:openvlRole,
    method:'Archival and oral material informed the reconstruction. A physical model relates buildings to the landscape, while a publication of approximately 400 pages holds research and archival material.',
    result:'The exhibition at Belqees Gallery in Nazareth’s Old Market ran from 23 May to 25 July 2026, with public conversations, talks, and workshops.',
    dateLabel:'23 May–25 July 2026',location:'Belqees Gallery · Nazareth',
    collaborators:['OpenVL','People from Saffuriya','Shaden Hamed-Safadi','Raghad Khoury','Dr. Saleh Abboud','Belqees Gallery'],sources:[story,{label:'Visualising Saffuriya — exhibition & publication',url:'https://store.open-vl.com/'},{label:'Founders’ dialogue — public programme',url:'https://store.open-vl.com/event/openvl-dialogue-2026-06-13'}],
    steps:[
      {title:'Research',text:'Historical maps and photographs, documents, and recorded memories form the source material.'},
      {title:'Reconstruct',text:'Digital reconstruction and a physical model relate architecture to the village landscape.'},
      {title:'Interpret',text:'An exhibition, publication, talks, and workshops create different ways to encounter the research.'},
    ],
  },
  {
    slug:'sheikh-mwanis',number:'04',title:'Sheikh Mwanis',area:'curation',kind:'case',
    cover:mediaPath('projects/sheikh-mwanis-jaffa.webp'),coverAlt:'Architectural models and source photographs at the Sheikh Mwanis exhibition in Jaffa',
    gallery:[{src:mediaPath('projects/sheikh-mwanis-jaffa.webp'),alt:'Detailed architectural models displayed beside source photographs in Jaffa',caption:'Beit Barakat, Jaffa · February 2025. Architectural models in dialogue with source imagery.'},{src:mediaPath('projects/sheikh-mwanis-taybe.webp'),alt:'Models, archival displays and a projected reconstruction at Tishreen Gallery',caption:'Tishreen Gallery, Taybe · October 2024. Images: OpenVL’s official presentation.'}],
    summary:'When architecture can no longer be scanned, scattered records and lived memories become a starting point.',
    context:'OpenVL describes Sheikh Mwanis as a reconstruction project for vanished architecture. Historical evidence and people’s memories expanded the initiative’s work beyond recording standing buildings.',
    contribution:openvlRole,
    method:'Maps establish spatial relationships; photographs and documents inform architectural detail; oral histories bring names and lived experience. The evidence varies by detail, and gaps remain part of the research.',
    result:'Models, archival displays, and digital experiences were presented at Tishreen Gallery in Taybe in October 2024 and Beit Barakat in Jaffa in February 2025.',
    dateLabel:'2024–2025',location:'Taybe & Jaffa',
    collaborators:['OpenVL','Tishreen Gallery','Beit Barakat'],sources:[story],
    steps:[
      {title:'Gather',text:'Bring maps, photographs, documents, and oral histories into a shared research context.'},
      {title:'Read',text:'Distinguish what each source supports, while keeping gaps and interpretations visible.'},
      {title:'Exhibit',text:'Models, archival displays, and digital experiences bring the research into a public setting.'},
    ],
  },
  {
    slug:'frameless-london',number:'05',title:'Palestinian places at FRAMELESS',area:'curation',kind:'case',
    cover:mediaPath('projects/frameless-church.webp'),coverAlt:'A church interior projected around seated guests at FRAMELESS in London',
    gallery:[{src:mediaPath('projects/frameless-church.webp'),alt:'A projected church interior surrounding guests at the FRAMELESS gala',caption:'An encounter at the scale of a room. FRAMELESS, London · 8 May 2025.'},{src:mediaPath('projects/frameless-architecture.webp'),alt:'Guests surrounded by a full-height projection of Palestinian stone architecture',caption:'Asfari Foundation gala, in collaboration with the Palestinian Museum. Images: OpenVL’s official presentation.'}],
    summary:'An archive at the scale of a room. 360° documentation created an immersive encounter with Palestinian heritage sites.',
    context:'On 8 May 2025, 360° documentation of ten heritage sites surrounded guests at FRAMELESS in London. OpenVL’s project narrative identifies the event as the Asfari Foundation fundraising gala, in collaboration with the Palestinian Museum.',
    contribution:openvlRole,
    method:'360° imagery translated documented places into an immersive environment. In the Rijksmuseum interview, Karim describes the emotional significance of encountering these places for Palestinians in the diaspora.',
    result:'The event offered a spatial introduction to places that some guests knew through stories, images, or inherited memory.',
    dateLabel:'8 May 2025',location:'FRAMELESS · London',
    collaborators:['OpenVL','Asfari Foundation','Palestinian Museum'],sources:[story,interview],
    steps:[
      {title:'Document',text:'360° documentation records views of ten Palestinian heritage sites.'},
      {title:'Translate',text:'The documented imagery is shared at room scale in an immersive environment.'},
      {title:'Encounter',text:'Visitors meet the sites spatially, connecting documentation with memory and public understanding.'},
    ],
  },
  {
    slug:'a-place-remembered',number:'06',title:'A Place Remembered',area:'documentation',kind:'upcoming',statusLabel:'Project introduction',
    summary:'My grandmother’s memories as a starting point for a virtual reconstruction. A personal thread between testimony, evidence, and place.',
    context:'This project grows from my grandmother explaining her memories and the work of reconstructing a place through her account. It sits alongside my broader practice of digital documentation.',
    contribution:'A family memory and virtual reconstruction project, introduced here through Karim’s account. Detailed project credits will accompany the source material.',
    method:'The approach brings testimony into dialogue with documentary evidence and reconstructed interpretation. Each layer has a different relationship to what can be remembered or established.',
    result:'A virtual reconstruction described by Karim. The testimony and associated images will be presented as a dedicated encounter when the selected recordings are available.',
    location:'',collaborators:[],sources:[],
    steps:[
      {title:'Testimony',text:'The remembered place begins with my grandmother’s own account and the details she chooses to describe.'},
      {title:'Evidence',text:'Documents and images can support, complicate, or leave open the details of a remembered place.'},
      {title:'Interpretation',text:'A reconstruction gives spatial form to the inquiry while preserving the distinction between testimony and evidence.'},
    ],
  },
];
