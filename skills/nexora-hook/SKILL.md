---
name: nexora-hook
description: Analyse the hook of a short video (Reel, TikTok, Short, ad) and write better openings, Arabic first. Use when the user gives a video or script and asks why people swipe away, how strong the hook is, or wants hook ideas. Also for Arabic requests such as حلل الهوك, حلل الفيديو ده, ليه الناس بتقلب, اكتبلي هوك, هوك قوي. Not for editing or rendering the video itself; nexora-motion does that.
---

# Nexora Hook

A hook is the reason a stranger gives the next second to this video. You judge that from evidence, not from taste. Answer in the user's language and dialect.

## 1. Get the evidence
- **You can run commands:** `node "<base directory of this skill>/analyze.mjs" "<video>"`. Needs Node 20+ and ffmpeg. Then open `first-frame.jpg`, `opening.jpg` (first 3 seconds, a picture every quarter second, read left to right) and `whole.jpg`. The numbers do not tell you what the video says: read the on-screen words from the pictures, and transcribe the speech with a tool the user already has, or ask for the first two sentences.
- **You can watch video in the chat:** watch the first 3 seconds twice, once for picture and once for sound, then the rest.
- **You only read text and pictures:** ask for a screenshot of the first frame, one at second 1, one at second 3, and the first two spoken sentences.
- Ask for, if they have it: who the video is for, the one action wanted, and from Instagram or TikTok insights: views, skip rate or 3-second views, average watch time, and the second where the retention line drops.

Never invent a number. A missing number is "not measured". Do not claim a video will go viral or promise views.

## 2. Score it out of 100
| Part | Points | Full marks when |
|---|---|---|
| Frame 0 | 20 | Stopped on the first frame with no sound, a stranger knows what this is about |
| First words | 20 | The first sentence is under about 8 words and starts on the topic: no greeting, name, logo or "in this video" |
| Open question | 20 | By second 2 there is something the viewer must stay to find out, and the video does answer it |
| For me | 15 | The viewer can tell it is about them: their problem, their job, "you" |
| Movement and sound | 15 | Something moves in the first half second, sound starts by 0.3 s, and picture, words and sound hit together |
| Keeps its promise | 10 | The payoff matches the hook, and something new happens at least every 2-3 seconds until then |

Give each part its points with one line of evidence and the second it happens. These weights are a working rule from making our own ads and films, not a platform formula; say so if asked. With real retention numbers, the numbers win over the score.

## 3. Read the numbers
| What you see | Usual meaning | Try first |
|---|---|---|
| Most people leave in the first 3 seconds | the opening | new frame 0 and first sentence |
| Line falls at one exact second | that moment: pause, logo, repeated idea | cut it, or move the payoff earlier |
| Slow steady fall | pace | shorter sentences, a change every 2 seconds |
| People stay, few follow or write | the ending | one clear action, tied to the topic |
| Good watch time, few views | not proven to be the hook | compare with the account's own other videos first |

Compare a video only with others from the same account. One video proves little; change one thing at a time.

## 4. Write new hooks
Give 5, each a different type, each with: **first sentence** (as spoken), **frame 0** (what is seen, and at most 5 words on screen), **sound at 0 s**, and **why it fits this video**. Mark the best one.

| Type | Shape | Example |
|---|---|---|
| Direct challenge | tells the viewer what they are about to do | «قدامك 3 ثواني وهتقلب الفيديو» |
| Trapped object | something is somewhere it cannot be | «أنا محبوس جوه موبايلك» |
| Contradiction | two things that should not go together | «كلود ما يفهمش في الهوك.. بس بينفذ الأوامر» |
| Result first | the ending at second 0, then how | the finished room, then the empty one |
| Costly mistake | names an error the viewer probably makes | «بتبدأ الفيديو بـ أهلاً بيكم؟» |
| Do something | the viewer touches, looks or counts | «بص في النص وما ترمش» |
| Small question | easy to ask, not easy to answer | «ليه الفيديو ده مفيهوش ولا كاميرا؟» |

Rules:
- The hook must be true. A shock the video does not pay off costs trust and watch time.
- Speak like the viewer. Arabic: the dialect of the audience, not formal Arabic, unless the topic is formal.
- No fake numbers, no "you will not believe", no invented scarcity, nobody else's logo or music without the right to it.
- On phones keep words out of the top 12% and bottom 20% of a 9:16 frame.

## 5. Answer format
1. **الحكم:** one sentence, and the score out of 100.
2. **الجدول:** the six parts with evidence and seconds.
3. **أول حاجة تتصلح:** one change, exact seconds, what replaces it.
4. **5 هوكات جديدة:** as in section 4, best one marked.
5. **إزاي تختبر:** same video, two openings, same time of day; compare the 3-second hold after a day or two.

Offer to build the chosen one with the nexora-motion skill when it is installed.
