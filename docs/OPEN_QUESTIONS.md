# Open questions (⚠ VERIFY)

Owner for all items: Dan. Each one is also marked in the data file it lives in.

Resolved on 24 Nov 2026: 8 exits, 1,000+ jobs, $50m+ raised, $250m+ value, Twangoo sold in 156 days, WumDrop seed-funded, Aretha added.

## Before go-live

1. **Photos.** I found no headshots in Drive or Gmail. Send square originals of at least 800px for Wayne and Aretha. Drop them in `public/images/team/`, or send them to me.
2. **Aretha.** Confirm her surname, title and one-line bio (`src/data/team.ts`). The role "Finance and operations" is my reading of her work on payments, payroll and admin.
3. **Focus areas** (`src/data/approach.ts`). Changed on 5 Dec 2026 from four horizontal categories to four verticals drawn from the portfolio: e-commerce and deals, insurance administration, SME finance, last-mile delivery. Claude proposed them; Dan asked for the swap but has not confirmed the list. Confirm them or name your own.
4. **Cheque size.** The "What we commit" line has no number. Add a range if you want one shown, like the Conviction and Mighty Capital profiles.
5. **Lake Como.** Resolved 7 Dec 2026 — Dan confirmed Como, Italy as a TAV base ("Add Como, Italy as another location for TAV"). Como, Italy now also appears in the footer, structured data and llms-full.txt alongside Cape Town.
6. **Wayne.** Approved the positioning and the content plan on 8 Dec 2026, asking for "venture builder" instead of "venture studio" (done). Still to confirm: his bio.

7a. **First insights piece.** Published 6 Dec 2026 under the byline Team Africa Ventures (Dan: he stays off the site). The admission line is Dan's choice, drawn from his September content log (a page reported live that returned not-found from 10 to 13 Sep). Wayne had not reviewed it before publication; his feedback goes into the next piece. Owner: Dan.

## Can wait

7. **18 vs 16.** The site lists 16 companies and shows 6 of the 8 exits, with a note that only public companies are listed. Add the missing ones if they can be named.
8. **Twangoo start year.** The deck says 2010; the old site says 2011. The timeline shows 2010.
9. **Click2Sure.** Can the acquirer and exit year be named?
10. **JinPay and Bulbshare.** JinPay closed and its licences were sold to BVNK (Dan, 2 Dec 2026); BVNK is no longer listed as a buyer. Confirm the year of the licence sale (2022 is from Dan's first note). Bulbshare (formerly listed as Latimer) is an exit to SMG; confirm TAV's role and year for both.
11. **ekaya, LifeQ, wineowine.** Confirm the descriptions.
12. **Wider team.** The 2019 list is hidden. Set `SHOW_WIDER_TEAM = true` once you have confirmed who is current.
13. **LinkedIn.** Add Wayne's profile URL if you want it shown.
14. **Domain and DNS.** Who controls the teamafricaventures.com DNS? That person needs to point `www` at Railway.
15. **New mark and the email signatures.** The site now uses the flat mark (heavy lines, solid ember seed). The email signatures installed in November still load the old logo from `public/email/tav-logo.png`, which this change leaves alone. Decide with Wayne whether the flat mark is the logo, then redo the signatures and that file together. Owner: Dan.
16. **Igor and Tala on the team page.** Added on 1 Dec 2026 with Dan's LinkedIn links (Igor Miazek, Tala Flaifel). Their titles ("Engineering and architecture", "AI engineering") and one-line summaries are drafted from Dan's meeting notes because LinkedIn could not be read; confirm both with them and add photos. Dan also named "Tal", taken to be Tala. Owner: Dan.
17. **William Chin on the team page.** Added on 2 Dec 2026 as Asia Chief of Staff (Dan's title) with his LinkedIn link. The one-line summary is drawn from his LinkedIn profile; confirm it with him and add a photo. Owner: Dan.
18. **Search Console and Bing Webmaster Tools.** Google done 3 Dec 2026: domain property verified under Dan's Google account (TXT google-site-verification on the root, in Cloudflare; keep it), sitemap-index.xml submitted and read, home page re-crawl requested. An old 2019 sitemap (page-sitemap.xml) is still listed and can be removed. Bing done 3 Dec 2026: teamafricaventures.com added to Dan's existing Bing Webmaster Tools account (Google sign-in) and verified through the Search Console link, which Bing keeps checking with read-only access; sitemap-index.xml submitted, and the five pages sent through URL Submission. Remaining: adding Wayne or info@ as an owner in both. Owner: Dan.
19. **Contact form email (Resend).** Done 2 Dec 2026: domain verified in Resend, `RESEND_API_KEY` set in Railway, and a test enquiry was delivered to info@. Remaining: Dan to confirm the test message arrived in the info@ inbox (not spam) and that replying goes to the visitor. Owner: Dan.
20. **Go-to-market commitment** (`src/data/approach.ts`). Rewritten on 5 Dec 2026 from "introductions" to "we build the first sales channel with you ... scale only once a customer pays back". Confirm with Wayne that TAV will run first campaigns on every build, and decide whether Hyperli's subscriber base can be named as a test channel. Owner: Dan.
21. **Profile links in the footer.** Added 5 Dec 2026: LinkedIn company page and Crunchbase, in the footer of every page and in the organisation's structured data (`profiles` in `src/data/site.ts`). Dealroom is left out because the profile is unclaimed and still says "Early stage investment fund run by entrepreneurs"; add it to `profiles` once it is claimed and updated. No X or Facebook profile exists. Owner: Dan.
22. **Team page introduction** (`teamIntro` in `src/data/team.ts`). "More than 30 years in business and more than 30 start-ups behind us" came over from the earlier site with no source, and it now sits beside a record of 18 companies. Confirm both figures, or change the line. Owner: Dan.
23. **Stricter headers, live since v2026.12.07-2 (issue #43).** Checked on production on 7 Dec: the buyer logos load in Chrome under `Cross-Origin-Embedder-Policy: credentialless`, and the weekly scan run by hand came back clean. ⚠ VERIFY the two things the deploy could not check: the buyer logos in the home page band in Firefox, and the email signature logo in a received email (the file is served unchanged and marked as showable elsewhere). Owner: Dan.
