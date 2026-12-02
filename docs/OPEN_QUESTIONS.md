# Open questions (⚠ VERIFY)

Owner for all items: Dan. Each one is also marked in the data file it lives in.

Resolved on 24 Nov 2026: 8 exits, 1,000+ jobs, $50m+ raised, $250m+ value, Twangoo sold in 156 days, WumDrop seed-funded, Aretha added.

## Before go-live

1. **Photos.** I found no headshots in Drive or Gmail. Send square originals of at least 800px for Daniel, Wayne and Aretha. Drop them in `public/images/team/`, or send them to me.
2. **Aretha.** Confirm her surname, title and one-line bio (`src/data/team.ts`). The role "Finance and operations" is my reading of her work on payments, payroll and admin.
3. **Focus areas** (`src/data/approach.ts`). Back-office services, customer operations, compliance and admin, and commerce operations are my reading of "incumbent, manual, people-oriented services". Confirm them or name your own.
4. **Cheque size.** The "What we commit" line has no number. Add a range if you want one shown, like the Conviction and Mighty Capital profiles.
5. **Lake Como.** The Geography line says "built from Cape Town and Lake Como". Confirm Lake Como should be named as a TAV base.
6. **Wayne.** Confirm he has seen and approves the studio positioning and his bio.

## Can wait

7. **18 vs 16.** The site lists 16 companies and shows 6 of the 8 exits, with a note that only public companies are listed. Add the missing ones if they can be named.
8. **Twangoo start year.** The deck says 2010; the old site says 2011. The timeline shows 2010.
9. **Click2Sure.** Can the acquirer and exit year be named?
10. **JinPay and Bulbshare.** JinPay closed and its licences were sold to BVNK (Dan, 2 Dec 2026); BVNK is no longer listed as a buyer. Confirm the year of the licence sale (2022 is from Dan's first note). Bulbshare (formerly listed as Latimer) is an exit to SMG; confirm TAV's role and year for both.
11. **ekaya, LifeQ, wineowine.** Confirm the descriptions.
12. **Wider team.** The 2019 list is hidden. Set `SHOW_WIDER_TEAM = true` once you have confirmed who is current.
13. **LinkedIn.** Add profile URLs for the partners if you want them shown.
14. **Domain and DNS.** Who controls the teamafricaventures.com DNS? That person needs to point `www` at Railway.
15. **New mark and the email signatures.** The site now uses the flat mark (heavy lines, solid ember seed). The email signatures installed in November still load the old logo from `public/email/tav-logo.png`, which this change leaves alone. Decide with Wayne whether the flat mark is the logo, then redo the signatures and that file together. Owner: Dan.
16. **Igor and Tala on the team page.** Added on 1 Dec 2026 with Dan's LinkedIn links (Igor Miazek, Tala Flaifel). Their titles ("Engineering and architecture", "AI engineering") and one-line summaries are drafted from Dan's meeting notes because LinkedIn could not be read; confirm both with them and add photos. Dan also named "Tal", taken to be Tala. Owner: Dan.
17. **William Chin on the team page.** Added on 2 Dec 2026 as Asia Chief of Staff (Dan's title) with his LinkedIn link. The one-line summary is drawn from his LinkedIn profile; confirm it with him and add a photo. Owner: Dan.
18. **Search Console and Bing Webmaster Tools.** The site is ready to be submitted (sitemap at `/sitemap-index.xml`), but verifying ownership needs Dan's Google and Microsoft accounts: each gives a TXT record to add in Cloudflare. Bing can import straight from Search Console once Google is verified. Daniel's and Wayne's LinkedIn URLs (item 13) would also let search engines and AI assistants link the partners to their profiles. Owner: Dan.
19. **Contact form email (Resend).** The form sends through Resend's free plan (100 emails a day). Until `RESEND_API_KEY` is set on the Railway service, the form tells visitors it could not send and offers their mail app. To finish: sign up at resend.com, add the domain teamafricaventures.com and its DNS records in Cloudflare, create a sending-only API key and add it to Railway yourself. Then send a test message and check that it arrives in info@ and that replying goes to the visitor. Owner: Dan.
