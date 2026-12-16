import {PLANETS_DATA,MOONS_DATA} from "./planets-data.js";
import {biomes,habitats} from "./field-guide.js";

// Destination id | prompt | correct answer | two distractors | explanation
const questions=Object.fromEntries(`learn-with-hatty|What helps you check a claim in a tutorial?|Compare its sources|Count the likes|Read only the title|A primary source lets you check what the creator actually used.
learn-cardano|What is a UTxO?|An unspent transaction output|A block timer|A staking pool|Think of an output as a coin that can be spent once. Change becomes a new output.
voi|Which feature matters most when sending many tiny payments?|Low transaction costs|Large icons|A long account name|A fixed fee takes a bigger share of a smaller transfer.
decentraland|What gives a virtual building its 3D shape?|A mesh|A playlist|A username|A mesh joins vertices into faces. Textures add surface detail.
hattys-news|How can you tell whether a news update is still relevant?|Check the publication date|Count the images|Read the comments first|Compare the date of the event with the date of the article and any later corrections.
hattys-gif-maker|Which change shortens an animation without cutting frames?|Reduce frame delay|Add a sticker|Increase resolution|Frame delay controls how long each image stays on screen.
openfocus|What does a focus timer help you plan?|A dedicated work interval|A screen size|A network address|A time block sets a clear boundary around one task.
audius|What does streaming let a listener do?|Play audio as it arrives|Edit the master recording|Change who wrote a song|A short buffer holds the next part of the track during playback.
publishox|Who writes a blog post?|The author|The browser|The hosting server|A publishing platform connects authors with readers who can respond to their work.
the-arena|What does a social feed organize?|Posts from creators|Graphics drivers|Hard drive partitions|A feed can show posts by time, by relevance or by who you follow.
chainers|What is a voxel?|A unit of 3D space|A musical note|A frame delay|Voxels build volumes from small cells, like blocks in a digital sculpture.
cointiply|What is a survey designed to collect?|Responses from participants|Graphics settings|Audio tracks|The questions and the people surveyed shape the results.
cryptonaut|What does a portfolio dashboard group together?|Holdings across assets|Browser extensions|Video clips|A dashboard summarizes quantities and values for a selected group of assets.
rollercoin|What does a mining simulator model?|A virtual mining setup|A weather forecast|A real power grid|A simulation uses game rules to represent equipment and production.
immutable|What does a layer two network aim to improve?|Transaction throughput|Monitor contrast|Audio volume|A second layer handles activity while using a base network for settlement.
faucetcrypto|What usually increases an RPG character’s level?|Experience points|File size|Screen brightness|Experience tracks progress toward a level threshold.
vie-faucet|What does a claim cooldown control?|Time between claims|Token supply|Display resolution|A cooldown limits how often an action can repeat.
suno|Which detail can steer the feel of a generated song?|Tempo and instrumentation|Image dimensions|Browser history|Specifying a slow tempo and acoustic guitar gives the model musical direction.
x-twitter|What keeps a response connected to its original post?|A reply thread|A screenshot crop|An audio filter|A thread preserves the surrounding conversation.
focus|How does following a creator affect a social graph?|Adds a connection|Rewrites their posts|Deletes their account|A social graph represents accounts as nodes and relationships as edges.
faucetpay|What is a micro-payment?|A small transfer of value|A tiny display|A short password|A processor can aggregate many small payments into a larger balance.
voi-maze|Which strategy helps you avoid retracing a maze?|Mark visited junctions|Always turn around|Ignore dead ends|Tracking visited paths helps you identify unexplored branches.
caseboard|What should a line between two clues represent?|A documented connection|Proof of guilt|An unrelated color|A link records a relationship that can be examined against the evidence.
bestplay|What does a play session measure?|One stretch of play|The age of a phone|The price of an app|A session runs from starting an activity to leaving it.
voi-shooter|What makes arcade movement consistent on different screens?|Elapsed time per frame|The longest username|Louder sound|Multiplying speed by elapsed time keeps distance consistent across frame rates.
pixels|What does a crafting recipe specify?|Ingredients and output|Chat history|Map brightness|A recipe converts a set of gathered items into something new.
stellar-assault|What keeps a high score useful across runs?|Saving the best result|Resetting it each frame|Changing the screen size|A high score updates when a run beats the previous record.
trippy|What creates a kaleidoscope pattern?|Repeated reflections|A timer alone|A single fixed dot|Rotating and reflecting one segment produces radial symmetry.
threatsphere|What does a point on a live activity map represent?|A reported event|A verified personal identity|Every device nearby|A map visualizes observations from its data sources and can have gaps.
infinitebaffle|What does self-hosting mean?|Running your own service|Following a channel|Buying a larger display|The operator manages the software, storage and maintenance.
wayvl-music|What does a playlist preserve?|A selection of tracks|A video resolution|An account balance|A playlist groups recordings so listeners can return to them.
satsman|Which unit represents a fraction of a bitcoin?|Satoshi|Pixel|Decibel|One bitcoin is divided into 100 million satoshis.
sapphire-crypto|What helps you interpret a market chart?|Its time range|The site logo|Page length|A daily chart and an hourly chart summarize different intervals.
zbd|What network is associated with Bitcoin payment channels?|Lightning|Bluetooth|A local display bus|Lightning channels can carry repeated payments between participants.
zkdid|What can a zero-knowledge proof demonstrate?|A claim without revealing its secret input|A faster display|Unlimited storage|A proof can confirm a condition while keeping underlying details private.
hosky|What often gives a meme community a shared identity?|Recurring jokes and artwork|Screen resolution|A server cable|Shared references let members recognize and remix a community’s humor.
autonomi|What is distributed storage?|Data held across multiple machines|A single handwritten note|A music genre|A distributed service coordinates storage across network participants.
affizy|Who provides space for ads on a website?|The publisher|The monitor manufacturer|The reader’s keyboard|An ad network brings publishers and advertisers together.
token-tokens|What does a price candle summarize?|Open, high, low and close|Four passwords|One user’s identity|Each candle represents price activity during a chosen interval.
iagon|What can a shared computing network pool?|Storage and processing capacity|Only profile pictures|Music lyrics|Independent machines can contribute resources to a common service.
palm-economy|What does tokenization create?|A digital representation of an asset|A new climate measurement|A faster processor|A digital record still depends on the quality of its underlying data.
voi-fountain|What is a community faucet used for?|Distributing small token amounts|Drawing maps|Writing music|A faucet distributes limited amounts according to its own eligibility rules.
quick-pad|What makes plain text easy to move between editors?|It stores characters without rich formatting|It requires one font|It is an animation|Plain text keeps the words independent of page styling.
local-cast|What does peer-to-peer casting connect?|A sending and receiving device|Two unrelated songs|Two printed pages|A sender shares media with a receiver over a connection between the devices.
brave-browser|What does a browser content blocker filter?|Selected page requests|The keyboard layout|Battery capacity|Filter rules can prevent selected resources from loading.
ghost-protocol|What might a photo contain alongside the image?|A capture timestamp|An extra camera lens|An audio playlist|Metadata can describe the camera, date and other capture details.
strike-finance|What does a derivative reference?|An underlying asset or index|A screen layout|A game level|A derivative is a contract whose value depends on a reference.
sentient|What makes code open source?|A license allowing inspection and reuse|A bright logo|A high download count|An open-source license defines permissions to study, modify and share code.
asi-alliance|Why might AI projects form an alliance?|Coordinate research and resources|Reduce monitor size|Eliminate every dataset|Collaboration lets teams work on complementary parts of a common goal.
gensyn|What changes during model training?|Model parameters|The monitor bezel|The filename alone|A learning algorithm adjusts parameters using feedback from examples.
nosana|What is AI inference?|Running a trained model on input|Manufacturing a chip|Renaming a dataset|Generating a response from a trained model is an example of inference.
neural-mesh|What do lines between neural units represent?|Weighted connections|Screen scratches|Folder names|Weights influence how strongly one unit affects another.
uprock|What does bandwidth describe?|Data capacity per unit of time|Screen height|Storage age|Bandwidth describes how much data a connection can carry in a given interval.`.split("\n").map(row=>{
  const [id,question,correct,a,b,fact]=row.split("|");
  const answer=[...id].reduce((n,c)=>n+c.charCodeAt(0),0)%3;
  const choices=[a,b];choices.splice(answer,0,correct);
  return [id,{question,choices,answer,fact}];
}));
export const worlds=[...PLANETS_DATA,...MOONS_DATA].filter(w=>w.id!=="hatty-sun");
export const terrainData={},fauna={...habitats},courses={};
const roots="Azure Moss Drift Solar Opal Ember Gale Mist Rune Dawn Pearl Gold Jade Tide Vesper Nova Coral Bloom Ice Cinder Storm Star Glass Copper Ash Moon Cloud Aqua Reef Dune Pine Iron Sun Rose Dust Night Iris Frost Glow Slate Blue Lime Fern Sea Sand Fire Rain Echo Violet Sky Ruby Mint Halo Silver Flame Snow".split(" ");
function tint(h,s,l){
  const channel=n=>{
    const k=(n+h/30)%12;
    return Math.round(255*(l-s*Math.min(l,1-l)*Math.max(-1,Math.min(k-3,9-k,1))));
  };
  return channel(0)*65536+channel(8)*256+channel(4);
}
for(const [index,w] of worlds.entries()){
  const h=(index*137+191)%360,root=roots[index],climate=index%3;
  const name=root+" "+["Reach","Canyon","Marsh","Grove","Terraces","Crater","Valley"][index%7];
  terrainData[w.id]={index,sector:w.sector,...(biomes[w.id]||{
    name,sky:tint(h,.71,.22),haze:tint(h+63,.75,.78),soil:tint(h+24,.39,.26),
    ridge:tint(h+7,.4,.46),leaf:tint(h+123,.69,.52),glow:tint(h+206,.95,.7),
    samples:[root+" ore",root+" bloom",root+" crystal"]
  })};
  fauna[w.id]=habitats[w.id]||{herd:root+["fin","stride","horn","wing"][index%4],
    storm:["Rain squall","Dust storm","Snowfall"][climate],cave:root+" Hollow",relic:root+" core"};
  courses[w.id]={name:w.label,desc:w.desc,...questions[w.id]};
}
export const resources=Object.keys(fauna).flatMap(id=>[1,2,3].map(i=>id+"/"+i));
