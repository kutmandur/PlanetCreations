export const MINIMUM_AGE_NOTICE = `Minimum age: You must be at least 16 years old to create a PlanetCreations account, submit content or use account-based features. Account registration by anyone under 16 is not permitted, including with parental or guardian permission. If applicable law requires a higher age, that higher age applies.`;

export const PRIVACY_POLICY = `Privacy Policy

Effective date: 14 December 2026

PlanetCreations is a free, independent fan project. It is not affiliated with or endorsed by Frontier Developments plc. The person responsible for the service is identified in the Legal Notice / Impressum.

1. Information processed

Account and profile information: When you create an account, PlanetCreations processes your email address, account identifier, username, profile details, preferences and authentication status. If you connect Discord, the associated Discord identifiers and profile information are processed.

Community content: Creations, descriptions, images, videos, comments, communities, events, collaborations, reports and moderation records are stored when you submit or interact with them.

Desktop client information: The client creates a random client identifier and a user-editable device display name so that queued actions can be delivered to the correct computer. Technical information such as client version, platform and error details may be processed when needed to provide or troubleshoot the service.

Notifications and personalization: Notification preferences and push tokens are stored when you enable notifications. Recommendation interests are processed only after your opt-in and can be disabled in Settings.

Mobile app: Your profile can include a country and social contact details that are visible to others. An optional Discord contact can also be provided in a creator application. The app does not use GPS to fill in your country. When signing in by username, a PlanetCreations Cloud Function checks your credentials through Firebase Authentication. The function does not store your password. Rate limits use hashed network and username identifiers to limit abuse.

The iOS app uses Apple App Attest and Firebase App Check to verify app requests. If you enable system notifications, Firebase Cloud Messaging and Apple Push Notification service process device tokens for delivery. You can disable notifications in Settings. The QR scanner processes camera frames on your device. Only a supported code's identifier is needed to look up the requested content. A photo chosen for the device theme stays on the device. Images you submit for publication are shared with the service.

The PlanetCreations app for iPhone and iPad is available only to people aged 18 or older, including guests. This additional requirement applies even if you already have a PlanetCreations account. To check access, the app asks Apple to share your age range. Where Apple requires age range sharing, the app also requires a confirmed age declaration. If you decline or the app cannot establish eligibility, access stays locked. The app checks again when you return from the background. It evaluates the response on your device without receiving your birth date, saving the response to disk or sending it to PlanetCreations servers.

PlanetCreations uses YouTube API Services. Before an embedded player loads, our server checks the video ID with YouTube. To avoid repeated requests, we store a hash of the video ID with an expiry time for seven days when embedding is denied or one hour when the status is unclear. These entries contain no viewer identifier. Expired entries are ignored and automatically removed. YouTube can deliver video content and ads, receive IP, device and playback data, and use cookies or similar technologies. See the Google Privacy Policy at https://policies.google.com/privacy. You may skip embedded playback and contact us through the Legal Notice with any questions.

Loading a preview image can send your IP address and the requested image identifier to its host, including YouTube. If you choose to open a video, the video provider may process connection, device and playback information under its own privacy policy.

2. Local files and credentials

The desktop client accesses only the game, backup and media folders that are required for the features you use. You choose the local Frontier Developments folder through a native folder dialog. Savegames, backups and media remain on your device unless you explicitly share them through an available sharing feature. The standard Creation form no longer offers savegame or backup uploads. Separate collaboration uploads remain available and transfer the files you choose after the required confirmation. Optional combined backups store the savegame and available associated media locally; a missing-media warning does not prevent backup creation.

Savefile analysis is disabled by default and can be enabled per game in the client settings. The analysis scripts run locally and do not upload savefiles or analysis results. Nerd mode is shown only locally while analysis is enabled for the relevant game. Manually submitted Park Info and PlanetCreations tags are community content and are stored with the Creation.

Creating a signed backup contacts the signing service and sends package metadata including identifiers, the original file name, file size, hashes, your backup note and creation time, together with authentication information. The signing request does not send the savegame or media payload. Do not put sensitive information in a backup note if you intend to request a signature.

In online mode, the desktop client displays the PlanetCreations.net web interface. That trusted interface receives a limited desktop bridge for features such as selecting configured game files, reading an in-game preview when local analysis is enabled, and local backup management. It does not receive unrestricted file-system access.

The desktop client may also load the Offline Manager interface from PlanetCreations.net so interface-only improvements can be delivered without replacing the installed application. In that view, the trusted interface receives capability-scoped access to the configured game, backup and media locations needed for the local management action you request, including scanning files, creating or restoring backups and installing or removing workshop or media packages. If the hosted interface is unavailable or incompatible, both the GitHub-distributed and Microsoft Store clients use their bundled Offline Manager instead. The hosted interface cannot add native permissions or capabilities to the installed application, does not receive general access to unrelated folders, and separate collaboration uploads still require confirmation.

OBS passwords and Streamlabs tokens are stored only on your device and are encrypted through the operating system credential protection provided by Electron safeStorage. They are used solely to connect to the locally configured streaming software and are not uploaded to PlanetCreations.

3. Purposes

Information is used to provide authentication, profiles, community features, content sharing, collaborations, signed backups, local file management, moderation, notifications, security, fraud prevention and user-requested support. PlanetCreations does not sell personal information.

4. Service providers and external services

PlanetCreations uses Google Firebase services for authentication, databases, server functions, application integrity checks and optional push notifications; Cloudflare R2 for collaboration files and previously uploaded packages; Discord for optional account linking and community integration; and Twitch or YouTube when you choose streaming or embedded-media features. The GitHub-distributed desktop version contacts GitHub to check for application updates. The Microsoft Store version receives application updates only through Microsoft Store.

These providers may process technical and account information according to their own terms and privacy notices. Data may be processed outside your country where legally permitted and protected by the safeguards used by the relevant provider.

5. Retention and control

Information is kept while it is required to provide the service, meet security and moderation obligations, resolve disputes or comply with law. You can edit profile data, disable personalization and notifications, unlink integrations and delete your account through Settings. Account deletion removes or anonymizes associated information where possible; limited security, moderation or legal records may be retained when required.

6. Security

PlanetCreations uses access controls, transport encryption, package integrity verification and operating-system encryption for local streaming credentials. No online service can guarantee absolute security, so please use a unique password and keep your device protected.

7. Minimum age and children

You must be at least 16 years old to create an account, submit content or use account-based features. PlanetCreations does not knowingly allow account registration by anyone under 16, including with parental or guardian permission. If an underage account is identified, it may be suspended and deleted together with associated personal information, subject to limited legal, security and abuse-prevention retention. Public pages that do not require an account may still be viewed where permitted by law. Content that exploits or endangers minors is prohibited and will be removed.

8. Contact and changes

Privacy requests can be made using the contact information in the Impressum / Legal Notice. This policy may be updated when features or providers change. The effective date above identifies the current version.`;

export const COMMUNITY_EVENT_NOTICE = 'The hosting community organizes this event. Prizes and sweepstakes are prohibited. Apple does not sponsor or participate in this event.';

export const COMMUNITY_GUIDELINES = `Community Content Guidelines

Effective date: 14 December 2026

PlanetCreations is a community for sharing creations and related content for supported park- and zoo-building games. These guidelines apply to creations, files, images, videos, comments, profiles, communities, events, collaborations and other user-generated content.

1. Share only content you may use

Upload only content you created or have permission to publish. Respect copyrights, trademarks, privacy, publicity rights and the rules of the games and third-party services involved. Do not claim an official relationship with Frontier Developments or another person or organization.

2. Keep the community safe

Do not post illegal content, malware, executable payloads, attempts to bypass package verification, scams, credential theft, doxxing, threats, harassment, hateful content, sexual exploitation, pornography or content that promotes serious harm. Content that exploits or endangers children is strictly prohibited.

3. Accurate and appropriate content

Titles, descriptions, tags, screenshots and file contents must accurately represent the Creation. Do not impersonate others, manipulate ratings or reports, spam, or deliberately publish corrupted or misleading packages. Apply appropriate descriptions and warnings where content may be sensitive.

Published content must relate to the selected supported game and its creations or community activities. Unrelated uploads and advertising are not allowed. A game reference does not make prohibited or harmful material acceptable. PlanetCreations does not offer a separate adult-content area.

Individual communities organize their own events. Prizes and sweepstakes are prohibited.

4. Reports and moderation

Use the in-product Report action when content or a user may violate these guidelines. Reports are reviewed by PlanetCreations moderators. Depending on severity and history, action may include hiding or removing content, restricting features, warnings, strikes, suspension or account termination. PlanetCreations may preserve limited records needed for abuse prevention and appeals.

5. Removal requests

PlanetCreations may remove or disable content that violates these guidelines, applicable law, third-party rights or Microsoft Store policy, including content identified in a request from Microsoft. Urgent legal, intellectual-property or safety requests can be submitted using the contact information in the Impressum / Legal Notice.

6. Appeals and changes

If you believe moderation action was incorrect, contact PlanetCreations with the affected account or content identifier and the reason for the appeal. These guidelines may be updated as the community and applicable rules evolve.`;

export const TERMS_OF_SERVICE_FALLBACK = `TERMS OF SERVICE

Last updated: 14 December 2026

1. About PlanetCreations

PlanetCreations ("PlanetCreations", the "Service") is a privately operated, non-commercial and free-to-use fan project run by Don Reichau from Switzerland (the "Operator").

PlanetCreations is not affiliated with, sponsored by, or endorsed by Frontier Developments plc. Planet Coaster, Planet Coaster 2, Planet Zoo, Planet Zoo 2, Frontier and related names, logos, game assets and trademarks belong to their respective owners.

These Terms govern the hosted website, community features, the PlanetCreations desktop client and the app for iPhone and iPad. Any licence published with the source code applies only to the material covered by that licence. It does not automatically apply to the hosted Service, PlanetCreations names or logos, third-party material, or content submitted by users.

By creating an account or using an account-based feature, you agree to these Terms. You must be at least 16 years old to create an account, submit content or use account-based features. Registration by anyone under 16 is not permitted, including with parental or guardian permission. If applicable law requires a higher minimum age, that higher age applies. If you meet the minimum age but still require parental or guardian permission to agree to these Terms under applicable law, you must obtain that permission.

The PlanetCreations app for iPhone and iPad is available only to people aged 18 or older, including guests. This additional requirement applies even if you already have a PlanetCreations account.

2. Accounts

You must provide accurate account information, keep your login credentials secure and notify the Operator if you believe your account has been compromised. You are responsible for activity performed through your account unless it resulted from circumstances outside your reasonable control.

Firebase Authentication, a service provided by Google, verifies sign-in credentials. If you sign in with a username, a PlanetCreations cloud function temporarily processes your password to authenticate you with Firebase. The function does not store your password.

Usernames and other public profile information may be visible worldwide. Do not publish personal information that you do not want to be public.

3. Free and non-commercial service

The Service is currently provided free of charge as a non-commercial fan project. There is no entitlement to continued availability, particular functions, permanent storage, support, or future updates.

The Operator may change, suspend or discontinue functions when reasonably necessary, including for security, legal, technical or cost reasons. Where practicable, material changes will be announced in advance.

4. User content and external media

"User Content" includes profile information, creation descriptions, comments, community and event content, links, media URLs, share codes, manually entered Park Info and tags, collaboration files, and previously uploaded PlanetCreations savegame packages.

You retain any rights you hold in your User Content. Rights in game assets and other third-party material remain with their respective owners.

You grant the Operator a worldwide, non-exclusive, royalty-free licence to host, cache, copy, technically process, display and make your User Content available solely as necessary to operate, secure and improve the Service. This licence ends when the relevant content is deleted, except where a limited continued copy is technically necessary, legally required, or already downloaded by another user.

PlanetCreations does not currently provide native image or video hosting. Images, videos and custom-media resources are generally supplied as links to external services. Those services have their own terms and privacy practices, and visitors' devices may connect directly to them when external content is displayed.

You must not submit content that:

- is illegal, fraudulent, deceptive or malicious;
- infringes copyright, trademark, privacy, personality or other rights;
- contains malware, harmful code or files intended to interfere with a device or service;
- contains pornography, sexual exploitation, graphic violence or unlawful hate content;
- harasses, threatens, bullies or unlawfully discriminates against another person;
- impersonates another person or organisation;
- contains confidential information or personal data you are not permitted to disclose;
- constitutes spam, phishing or manipulation of votes, rankings or platform functions; or
- violates the applicable game licence, platform rules or the terms of a linked third-party service.

5. Creation sharing, local backups and savefile analysis

The standard Creation form no longer provides savegame or backup uploads, and Creation pages no longer provide Direct Install. Creations may use game sharing codes and external links. Separate community-media and collaboration-sharing features remain subject to these terms and the permissions shown in the relevant feature. Removing an upload feature does not itself delete previously shared files or third-party copies.

5.1 Local backups and signatures

The desktop client supports local backup creation, import and restoration for supported file formats, including signed PlanetCreations backups. You may optionally include a savegame and its associated media in one backup. Only media that can be identified and found can be included. Missing media produces a warning and does not prevent creation of a backup containing the available files. Such a backup may therefore be incomplete. Check its contents and warnings before relying on it.

Importing or restoring a combined backup can retain its included media in the local media library; activating media for use in a game remains a separate action. Compatibility depends on the game, its version, installed content and supported file format. Keep independent copies before restoring, replacing or removing files.

Signing a backup requires an online request that sends package metadata, such as the game identifier, file name, size, hashes, backup note and creation time, together with authentication information to the signing service. The signing request does not upload the savegame or media payload. A valid signature supports package integrity and signer attribution; it does not certify ownership rights, safety, completeness, game compatibility or the accuracy of Park Info.

5.2 Optional local savefile analysis

Savefile-reading and analysis scripts are disabled by default and can be enabled separately for each supported game in the desktop client settings. They are unofficial tools, comparable to using a mod, and you choose whether to use them at your own risk. They are intended to read saves without changing them. Game updates and unsupported formats can cause errors, incomplete results or incompatibility. This risk notice does not limit any rights or liability that cannot lawfully be excluded.

Analysis runs on your device. The analysis feature does not upload your savefiles or analysis results. It is separate from online backup signing and any sharing action you explicitly request. Disabling analysis leaves ordinary file lists and local backup functions available, but analysis-dependent statistics, previews and automatic media discovery may be unavailable. Existing media associations can remain available. Nerd mode is available only locally and only while savefile analysis is enabled for the relevant game; it is not part of public Creation pages.

5.3 Shared packages and third-party rights

Separate collaboration uploads and previously shared packages may be stored and delivered through the Service. Package-format and signature checks do not confirm copyright ownership, legality, compatibility, quality or freedom from harmful content. Share only files and media that you have permission to redistribute, and do not include secrets, personal information or unauthorised third-party material.

Rights and permissions for previously shared packages continue to apply. Recipients may use them for personal, non-commercial gameplay subject to the applicable game licence and third-party rights; a signature does not authorise resale, false claims of authorship or unauthorised redistribution. Removing an upload feature does not revoke copies already downloaded by others. Storage, retention and deletion are described in the Privacy Policy and the account-deletion notice.

6. Communities, collaborations and moderation

Community owners and authorised community ranks may manage membership, invitations, applications, roles, events and community content according to their configured permissions. They must use those functions fairly and only for their intended purpose.

Each hosting community independently organizes its creative events. The community sets and communicates its rules, manages entries and is responsible for how results are determined and announced. PlanetCreations provides tools for submissions, voting and rankings and enforces the Community Guidelines. Prizes, prize draws and sweepstakes are prohibited. Apple does not sponsor, organize or participate in these events.

The Operator may investigate reports and may remove or restrict content, revoke invitations, limit functions, issue warnings, suspend accounts or terminate accounts where reasonably necessary to enforce these Terms, protect users or the Service, or comply with law. There is no obligation to proactively monitor every item of User Content.

If you believe that a creation is illegal, violates these Terms or infringes your rights, you can use the Report feature available on each creation page. Describe the issue as precisely as possible. The report is associated with the relevant creation and your signed-in account so that it can be reviewed by authorised moderators.

If you cannot use the Report feature, or if a claim requires supporting documents or a detailed rights-holder notice, email info@planetcreations.net and include the relevant URL or creation ID, an explanation of the issue, your contact details and, where applicable, evidence that you hold or represent the affected rights. Reports and claims will be reviewed as promptly and impartially as reasonably possible.

7. Park Info, tags and other users' content

Park Info, including areas, attractions, ratings, build costs, construction-part counts and other statistics, contains information supplied or edited by the creator. These figures are not verified game metadata or a guarantee by PlanetCreations. Existing values retained from earlier versions can be edited or cleared. Blank optional fields are not displayed. Creators are responsible for keeping their descriptions and statistics accurate and for correcting misleading information.

PlanetCreations uses its own user-entered tag system. In-game tags are no longer displayed or imported into that tag system. A displayed rating, count or tag does not imply an endorsement by the game developer or PlanetCreations.

User Content reflects the views and responsibility of the user who submitted it. The Operator does not endorse it and does not guarantee that it is accurate, lawful, available or suitable for a particular purpose.

Do not rely on PlanetCreations as the sole location of important information or files. If you download another user's package, you are responsible for checking that your use is permitted and for maintaining local backups before installation.

8. Third-party services

The Service relies on third-party infrastructure and integrations, including Google Firebase, Cloudflare R2, GitHub, Discord and user-selected external media hosts. Their services may be unavailable, changed or governed by additional terms. PlanetCreations is not responsible for a third-party service beyond the extent required by applicable law.

PlanetCreations uses YouTube API Services. By using the YouTube features of PlanetCreations, you agree to be bound by the YouTube Terms of Service at https://www.youtube.com/t/terms.

9. Data and privacy summary

The Operator processes account, profile, creation, community, event, moderation, notification and technical data to provide and secure the Service. Optional features may additionally process Discord connection data, push-notification tokens or interest preferences when you enable them.

Google Firebase provides authentication, database, hosting, cloud-function and notification infrastructure. Google generally acts as a processor for user data under its applicable data-processing terms, although some service and diagnostic data may be processed by Google under its own terms.

Cloudflare R2 stores collaboration files and previously uploaded savegame packages. Cloudflare generally acts as a processor under its Data Processing Addendum. External images, videos and links remain with the external providers selected by users.

Data is retained for as long as required for the relevant account or feature, security and abuse prevention, compliance with law, or the establishment and defence of legal claims. Public content remains until it is deleted by an authorised user or moderator. Account deletion initiates deletion of the account and associated content, subject to limited technical, legal and security retention.

Depending on the law applicable to you, you may have rights to information, access, correction, deletion, restriction, objection or data portability. Requests can be sent to info@planetcreations.net. You may also have the right to contact the Swiss Federal Data Protection and Information Commissioner (FDPIC/EDÖB) or, where the EU GDPR applies, a competent EU supervisory authority.

10. Liability

The Service and user-provided content are provided on an "as available" basis. The Operator does not guarantee uninterrupted operation, permanent storage, the accuracy of User Content, compatibility with all systems or game versions, or that every defect will be corrected.

To the maximum extent permitted by applicable law, the Operator is not liable for indirect or consequential loss, loss of game progress, loss of data, loss caused by User Content, or disruption caused by third-party services. You are responsible for keeping independent backups before installing, replacing or restoring game files.

Nothing in these Terms excludes or limits liability for intent, gross negligence, personal injury, or any other liability that cannot lawfully be excluded or limited.

11. Ending use of the Service

You may stop using the Service at any time and request or initiate deletion of your account using the available account functions. For previously uploaded attachments, use the available content-deletion functions or contact the Operator. Uninstalling the client or deleting an account does not itself remove independent local backups or copies held by other people.

The Operator may suspend or terminate access for a serious or repeated breach of these Terms, a security threat, unlawful activity, or a legal requirement. Where appropriate and reasonably possible, the Operator will provide notice or an opportunity to correct the issue.

12. Changes to these Terms

These Terms may be updated to reflect changes to the Service, law or security requirements. Material changes will be communicated in an appropriate manner before they take effect where reasonably possible. If consent to a change is legally required, it will be requested separately.

13. Governing law

These Terms are governed by Swiss law to the extent that a choice of law is permitted. Mandatory protections and mandatory places of jurisdiction under the law applicable to a user remain unaffected.

14. Contact

Operator: Don Reichau
Email: info@planetcreations.net
Legal notice: https://planetcreations.net/#/impressum`;

export const ACCOUNT_DELETION_NOTICE = 'Account deletion: Requests immediately fence off new account writes. Cleanup starts after a minimum 22-minute safety period for in-flight operations and can take longer when retries are necessary. The saved deletion receipt distinguishes acceptance from completion. Personal collaboration text and attributable media references are removed; shared technical history is retained as Deleted user and is deleted with the collaboration. Event votes remain without an account identifier. An owned community is deleted after your explicit confirmation unless you transfer ownership first; other members’ creations remain. Minimal deletion locks and anonymous completion receipts expire 30 days after completion (physical TTL cleanup may occur later). Third-party copies, provider logs and backups follow their own retention rules; removing a link does not erase media hosted by another provider. Contact us via the Legal Notice for questions or a delayed request.';

export const CONTENT_REVIEW_NOTICE = 'Only content relevant to the selected supported game and its community activities is allowed. Unrelated, harmful and prohibited content can be reported; there is no adult-content area. Content safety: You can report content and block accounts from the website. Blocking stops direct invitations and attributed notifications without removing shared project access. Moderators may withhold reported display text or media references; affected authors can request another review in Settings. Private restoration copies and review records become eligible for cleanup 30 days after a review action and are removed by a scheduled worker. Restoration cannot overwrite newer author edits. Text filtering and human review are moderation aids; media is not automatically classified. For urgent concerns or if you cannot sign in, use the contact details in the Legal Notice.';
