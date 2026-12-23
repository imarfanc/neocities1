// Trusted, local guide content. Step IDs are used by saved checklists.
const guideData = {
  backup: [
    {
      id: 'files',
      title: 'Review your files and cloud storage',
      content: `
        <ul>
          <li>Check <strong>Desktop, Documents, Downloads</strong> and Photos for every user. Include local mail and app data.</li>
          <li>Let iCloud and other cloud services finish syncing. Check recent files on another device.</li>
          <li><strong>Sync isn’t a separate backup.</strong> Download cloud-only files and export original photos for backup.</li>
        </ul>
        <a href="https://support.apple.com/en-us/108306">Copy your iCloud data</a>`,
    },
    {
      id: 'access',
      title: 'Make sure you can sign back in',
      content: `
        <ul>
          <li>Know your Mac administrator password, Apple Account (formerly Apple ID) password and Wi-Fi password. Check that you can receive verification codes without this Mac.</li>
          <li>Confirm you can unlock your password manager on another device. Secure any recovery codes, app licenses and authenticator transfers you’ll need.</li>
          <li>Keep these details somewhere safe <strong>off this Mac</strong>. Never enter passwords in this guide.</li>
        </ul>
        <a href="https://support.apple.com/en-us/102660">Apple Account verification codes</a>`,
    },
    {
      id: 'drive-ready',
      title: 'Connect a backup drive',
      content: `
        <ul>
          <li>Plug the Mac into power. Connect a dedicated external drive. Apple recommends at least <strong>twice the Mac’s storage capacity</strong> for Time Machine.</li>
          <li>Open <strong>Apple menu → System Settings → General → Time Machine</strong>.</li>
          <li>If the disk isn’t configured, choose Add Backup Disk (+), select the external drive and choose Set Up Disk. Check its name and capacity. <strong>Stop if asked to erase a drive with files you need.</strong></li>
          <li>If you encrypt the backup, store the backup password separately. You’ll need it to restore.</li>
        </ul>
        <a href="https://support.apple.com/en-us/104984">Set up Time Machine</a>`,
    },
    {
      id: 'copy',
      title: 'Run a Time Machine backup',
      content: `
        <ul>
          <li>Save your work. Check Time Machine’s <strong>Options</strong> to make sure important folders aren’t excluded.</li>
          <li>Choose <strong>Back Up Now</strong> from the Time Machine menu in the menu bar, or let the automatic backup finish. Keep the disk connected until it’s done.</li>
          <li>Using another backup method? Make a separate copy of everything you need on external storage. A manual file copy won’t recreate your user account or settings.</li>
        </ul>
        <a href="https://support.apple.com/en-us/102307">Mac backup options</a>
        <aside class="helpers">
          <h3>Optional folder helpers</h3>
          <p>For extra copies of ordinary files, not a replacement for Time Machine. Review the scripts first. Nothing runs here. Choose your own source and destination in Terminal.</p>
          <a href="helpers/README.md" target="_blank" rel="noopener">Instructions and limits</a>
          <a href="helpers/inventory.zsh.txt" download="inventory.zsh">Inventory ↓</a>
          <a href="helpers/copy-folder.zsh.txt" download="copy-folder.zsh">Copy folder ↓</a>
          <a href="helpers/verify-folder.zsh.txt" download="verify-folder.zsh">Verify copy ↓</a>
        </aside>`,
    },
    {
      id: 'verified',
      title: 'Verify your backup and eject the drive',
      content: `
        <ul>
          <li>Check the latest successful backup date and time on the external disk. Don’t rely on a local snapshot stored on this Mac.</li>
          <li>Browse the backup for recent and irreplaceable files. Test restoring a disposable sample and open it, or open files directly from a manual copy. <strong>If anything is missing or unreadable, stop.</strong></li>
          <li>In Finder, eject the backup disk and unplug it. Print both checklists or open this guide on another device. Erasing the Mac removes browser progress, too.</li>
        </ul>
        <a href="https://support.apple.com/guide/mac-help/restore-files-mh11422/mac">Restore items with Time Machine</a>`,
    },
  ],
  setup: [
    {
      id: 'method',
      title: 'Check your Mac and choose a reset method',
      content: `
        ${illustration('method', 'About This Mac showing an Apple M4 chip and the macOS version.')}
        <p>Open <strong>Apple menu → About This Mac</strong>. Look for “Chip” with an Apple chip name. This guide is for Apple silicon running <strong>${options.system}</strong>, the latest public release checked ${options.verified}.</p>
        <ul>
          <li>If the Mac was repaired or you’re unsure, check System Settings → General → About → Parts &amp; Service, if shown. Finish pending repairs first.</li>
          <li>Choose <strong>Erase All Content and Settings</strong> to keep your installed macOS. It doesn’t upgrade your Mac. Use Recovery only if this option is unavailable.</li>
          <li>Keep power and internet connected. For a work or school Mac, check with IT before proceeding.</li>
        </ul>
        <a href="https://support.apple.com/en-us/109033">Latest macOS version</a>
        <a href="https://support.apple.com/en-us/150285">Golden Gate 27.3.1 release</a>
        <a href="https://support.apple.com/en-us/116943">Identify Apple silicon</a>
        <a href="https://support.apple.com/en-us/123128">Check for unfinished repairs</a>`,
    },
    {
      id: 'erased',
      title: 'Erase your Mac using one method',
      content: `
        <p><strong>Proceed only with a verified, disconnected backup.</strong> Use one route, not both. Enter credentials only on your Mac.</p>
        <h3>Erase Assistant · recommended</h3>
        ${illustration('erase', 'General settings, with Erase All Content and Settings under Transfer or Reset.')}
        <ol>
          <li>Open Apple menu → System Settings → General → <strong>Transfer or Reset</strong>. Choose Erase All Content and Settings.</li>
          <li>Enter your administrator password, review what will be removed and enter your Apple Account password if asked. Confirm the final erase only when ready.</li>
          <li>After restart, reconnect input devices and join Wi-Fi or Ethernet for activation if prompted. Wait for Setup Assistant. <strong>Skip Recovery.</strong></li>
        </ol>
        <a href="https://support.apple.com/en-us/102664">Erase All Content and Settings</a>
        <h3>Recovery · only if Erase Assistant is unavailable</h3>
        ${illustration('recovery', 'Apple silicon startup options with Options selected beside Macintosh HD.')}
        <ol>
          <li>If possible, sign out of iCloud and iMessage first. Shut down. Connect a wired keyboard and mouse if needed.</li>
          <li>Hold the power button until “Loading startup options” appears. Release it, choose <strong>Options → Continue</strong> and authenticate if prompted.</li>
          <li>Open Disk Utility. Locate <strong>Internal → Macintosh HD</strong>. Never select an external disk. If you see extra volumes, can’t identify the startup volume or have any doubts, stop and check Apple’s instructions.</li>
          <li>For the standard layout, select Macintosh HD → Erase. Use the name Macintosh HD and format <strong>APFS</strong>. Choose Erase Volume Group if offered, otherwise Erase. Follow the Apple Account and confirmation prompts.</li>
          <li>After restart, choose your language and connect to the internet to activate. Select Exit to Recovery Utilities → <strong>Reinstall macOS</strong>. Install on Macintosh HD, not the Data volume. Allow all restarts. Recovery may offer an earlier version after an upgrade.</li>
        </ol>
        <a href="https://support.apple.com/en-us/102773">Manual preparation</a>
        <a href="https://support.apple.com/en-us/102518">Start Recovery</a>
        <a href="https://support.apple.com/en-us/102506">Erase on Apple silicon</a>
        <a href="https://support.apple.com/en-us/102655">Reinstall macOS</a>`,
    },
    {
      id: 'migration',
      title: 'Start Setup Assistant and choose how to set up',
      content: `
        ${illustration('migration', 'Setup Assistant with choices for a new setup, a transfer or a nearby device.')}
        <p>Continue only if you’re keeping the Mac. For a new owner, shut down at Setup Assistant. Otherwise, select your language, region and keyboard as prompted. Screen order can vary.</p>
        <ul>
          <li><strong>Fresh start:</strong> choose to set up as new. Keep the backup disconnected.</li>
          <li><strong>Transfer:</strong> reconnect your backup disk at the transfer prompt. Choose the option for a Mac, Time Machine or startup disk. Select the backup, date, accounts and files to bring over.</li>
          <li>You can also follow the prompts to set up with a nearby iPhone or iPad if offered.</li>
        </ul>
        <a href="https://support.apple.com/guide/macbook-air/set-up-your-mac-apd831707cb3/2026/mac/27">Setup Assistant in macOS 27</a>
        <a href="https://support.apple.com/en-us/102551">Transfer from Time Machine</a>`,
    },
    {
      id: 'accessibility',
      title: 'Choose accessibility options and connect to a network',
      content: `
        ${illustration('accessibility', 'Accessibility choices for vision, hearing, mobility, speech and cognition.')}
        <ul>
          <li>At <strong>Accessibility</strong>, choose any vision, hearing, mobility, speech or cognitive support you need. Choose Not Now to skip this screen.</li>
          <li>Select Wi-Fi and enter its password, or connect Ethernet and choose Other Network Options if prompted.</li>
          <li>Allow required updates and review Data &amp; Privacy when shown.</li>
        </ul>`,
    },
    {
      id: 'account',
      title: 'Choose your Mac account name and password',
      content: `
        ${illustration('account', 'Example computer account for Alex Chen with the short account name alex.')}
        <ul>
          <li>When creating a computer account, enter your <strong>Full Name</strong> (for example, Alex Chen). If you transferred an account, follow its login prompts instead of creating a duplicate.</li>
          <li>Check the suggested <strong>Account Name</strong> or user name before continuing. A short name without spaces, like <strong>alex</strong>, gives you a home folder like <strong>/Users/alex</strong>. It’s harder to change later.</li>
          <li>Set and verify a strong Mac login password. This local account is separate from your Apple Account. If you add a hint, don’t reveal the password.</li>
        </ul>
        <a href="https://support.apple.com/en-us/102547">Account names and home folders</a>`,
    },
    {
      id: 'privacy',
      title: 'Sign in and review privacy settings',
      content: `
        ${illustration('privacy', 'Apple Account sign-in with a field for email or phone number and an option to set up later.')}
        <ul>
          <li>Sign in to your Apple Account for iCloud and Apple services, verify with a trusted device or number, or choose Set Up Later if available. Review the terms before accepting.</li>
          <li>Review Location Services, analytics sharing, Screen Time and automatic updates as offered. Choose Customize Settings if you want to review defaults individually.</li>
          <li>If FileVault appears, choose how to recover access. Store any recovery key securely off the Mac. Set up Touch ID if supported and desired.</li>
        </ul>`,
    },
    {
      id: 'welcome',
      title: 'Choose Siri settings and finish at Welcome',
      content: `
        ${illustration('welcome', 'Final Welcome screen with Get Started.')}
        <ul>
          <li>If offered, turn on <strong>Siri</strong> and follow the voice prompts, or skip it. Decide separately whether to share audio to improve Siri and Dictation.</li>
          <li>Review Apple Intelligence, Apple Pay and appearance options if shown. Availability varies by Mac, language and region.</li>
          <li>At the final <strong>Welcome</strong> screen, choose <strong>Get Started</strong> if shown. This completes Phase 2.</li>
        </ul>
        <a href="https://support.apple.com/guide/mac-help/mchl6b029310/mac">Siri on Mac</a>`,
    },
  ],
};

function illustration(name, description) {
  return `<figure>
    <img src="screens/${name}.svg" width="400" height="250" alt="${description}">
    <figcaption>Illustration · Not an exact screenshot</figcaption>
  </figure>`;
}
