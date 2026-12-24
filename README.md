# Fern installer

A web page that installs Fern, firmware for the **EEGO A4** e-reader, over USB. It works in Chrome and Edge
on a computer.

> [!WARNING]
> Only for the EEGO A4. Installing firmware can leave a reader unable to start, so make a full backup first.
> You use it at your own risk.

**[Open the installer](https://jordanej.github.io/fern-installer/)**

The firmware comes from the newest [release of Fern](https://github.com/JordanEJ/fern/releases). After a new
release, run the **Installer page** workflow in the Actions tab to update the page.

## Credits

- [CrossPoint Reader](https://github.com/crosspoint-reader/crosspoint-reader), which Fern is built on
- [crosspoint-tools](https://github.com/crosspoint-reader/crosspoint-tools) and
  [esptool-js](https://github.com/espressif/esptool-js), for the connection to the reader
- [Fredoka](https://github.com/hafontia/Fredoka-One), the font of the title

The page has the MIT licence. The parts in `site/vendor` keep their own licences, which are next to them. The
firmware is under GPLv3 as a whole: see `LICENSE` in each release of Fern.
