# Nexora Motion

**فيديوهات موشن جرافيك بالعربي، مكتوبة كلها بالكود.** قول لـ Claude Code عايز إيه، وهو يكتب الفيلم ويطلّع MP4 طولي جاهز للنشر، بالكلام والشخصيات والمؤثرات والمزيكا.

Arabic-first motion graphics made entirely in code. Tell Claude Code what you want and get a finished vertical MP4 with text, characters, sound effects and music. [English below](#english).

<p align="center"><img src="docs/intro.gif" width="300" alt="فيلم تعريفي معمول بالأداة"></p>
<p align="center"><a href="docs/intro.mp4">شوفه بالصوت</a> · <a href="examples/intro/film.js">الكود بتاعه</a></p>

## التركيب

محتاج [Node.js 20+](https://nodejs.org) و[ffmpeg](https://ffmpeg.org/download.html) ومتصفح Chrome أو Edge. بعدها جوه Claude Code:

```
/plugin marketplace add mezobnsalama2006-spec/nexora-motion
/plugin install nexora-motion@nexora
```

واطلب الفيديو بكلامك:

> اعمل فيديو موشن 15 ثانية لعرض على القهوة عندي، السعر 60 جنيه بدل 90، والناس تبعت كلمة «قهوة»

كلود بيسألك عن اللي ناقص، يكتب السكريبت، يراجع الصور بنفسه، ويطلّع الفيديو. النتيجة بتختلف حسب طلبك، والأسلوب واحد.

## فيه إيه

![لقطات من القوالب](docs/frames.jpg)

- **3 قوالب جاهزة:** إعلان عرض وسعر، وحوار كرتون بين زبون ومحل، وشخصية 3D.
- **شخصية 3D كاملة** بتمشي وتجري وتطير وتتكلم، وتختار شعرها ولبسها، في الأهرامات أو باريس أو اليابان أو فوق السحاب.

  ![الشخصية الـ 3D](docs/person3d.jpg)

- **شخصيات** بتتكلم وترمش وتشاور، وشفايفها بتمشي مع ملف الصوت لو حطيت واحد.
- **مزيكا و12 مؤثر** متولدة بالكود، من غير عينات صوت من حد.
- **فحص تلقائي** لأي كلمة ممكن أزرار الموبايل تغطيها.
- **عربي من غير تكسير**، بخط Cairo.

التعليق الصوتي مش جزء من الأداة: بتحط ملف الصوت بتاعك، وهي بتظبط الحركة عليه.

## تحليل الهوك

كلود لوحده ما يفهمش في الهوك، بس بينفّذ أوامر. مهارة [nexora-hook](skills/nexora-hook/SKILL.md) هي الأوامر دي، وبتتركب مع نفس الأداة:

> حلل الهوك في الفيديو video.mp4

بتقيس أول 3 ثواني (الحركة والصوت والقطعات)، وتدّي درجة من 100 بالدليل، وتقولك أول حاجة تتصلح بالثانية، وتكتبلك 5 هوكات جديدة. الدرجة بتساعدك تصلّح، ومش ضمان لعدد مشاهدات. ومن غير كلود كود: `node skills/nexora-hook/analyze.mjs video.mp4` (محتاج Node وffmpeg بس).

## بأداة تانية أو من غير أداة

أي أداة ذكاء اصطناعي بتفتح فولدرات وتشغّل أوامر، زي Codex أو Cursor، تقدر تمشي على [AGENTS.md](AGENTS.md). الأفضل كلود مدفوع، ده اللي جربنا بيه. ولو عايز تكتب بإيدك:

```bash
git clone https://github.com/mezobnsalama2006-spec/nexora-motion
cd nexora-motion/skills/nexora-motion
npm install
node engine/cli.mjs new offer my-ad      # أو dialogue أو person3d
node engine/cli.mjs sheet my-ad          # 12 لقطة في صورة واحدة
node engine/cli.mjs render my-ad         # my-ad/out/my-ad.mp4
```

عدّل `my-ad/film.js`. كل الأوامر والدوال مشروحة في [SKILL.md](skills/nexora-motion/SKILL.md).

## English

Needs Node.js 20+, ffmpeg, and Chrome or Edge. Install in Claude Code with the two `/plugin` commands above, then ask for a motion graphics video in your own words. Each film is one `film.js`: scenes are functions of time drawn on a canvas, so every frame is reproducible. The engine renders 30 fps H.264, synthesizes the music and effects, lowers them under your voice file, moves mouths with it, and warns when text leaves the phone safe area. Voiceover is not included; bring your own file. The `person3d` template adds a posable 3D cartoon person and ready places, built with three.js. It also runs without Claude, as shown above.

The `nexora-hook` skill analyses the first seconds of a Reel, TikTok or Short: it measures movement, cuts and sound, scores the hook out of 100 with evidence, names the first thing to fix and writes five new openings.

## License

Code: [MIT](LICENSE). Films you make are yours, with no credit needed. 3D uses [three.js](https://threejs.org) (MIT). Font: Cairo, [SIL OFL 1.1](skills/nexora-motion/fonts/OFL.txt).

Made by [Nexora Hub](https://nexorahub.shop).
