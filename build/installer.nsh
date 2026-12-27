; Banknoten-Darkmode-Assistent für 50-Milliarden-Mall (Windows NSIS)
; Bindet eine eigene Willkommensseite (mit 164x314-Sidebar) und
; gestochen scharfe unskalierte Header-/Sidebar-Bitmaps ein.

!ifndef MUI_WELCOMEFINISHPAGE_BITMAP_NOSTRETCH
  !define MUI_WELCOMEFINISHPAGE_BITMAP_NOSTRETCH
!endif

!ifndef MUI_UNWELCOMEFINISHPAGE_BITMAP_NOSTRETCH
  !define MUI_UNWELCOMEFINISHPAGE_BITMAP_NOSTRETCH
!endif

!ifndef MUI_HEADERIMAGE_BITMAP_NOSTRETCH
  !define MUI_HEADERIMAGE_BITMAP_NOSTRETCH
!endif

!macro customWelcomePage
  !define MUI_WELCOMEPAGE_TITLE_3LINES
  !define MUI_WELCOMEPAGE_TITLE "$(mallWelcomeTitle)"
  !define MUI_WELCOMEPAGE_TEXT "$(mallWelcomeText)"
  !insertmacro MUI_PAGE_WELCOME
!macroend

!macro customHeader
  !ifndef BUILD_UNINSTALLER
    LangString mallWelcomeTitle ${LANG_GERMAN} "Willkommen bei 50-Milliarden-Mall"
    LangString mallWelcomeText ${LANG_GERMAN} "Dieser Assistent installiert 50-Milliarden-Mall (${VERSION}) auf deinem Computer.$\r$\n$\r$\nGib 50 Milliarden Huebenthaler aus, bevor die Polizei eintrifft – inklusive 3D-Mall, Kronkorken-Skilltree, 3-Stufen-Laden-Logistik und Offline-Desktop-App.$\r$\n$\r$\nKlicke auf Weiter, um die Installation zu starten."
    LangString mallWelcomeTitle ${LANG_ENGLISH} "Welcome to 50-Milliarden-Mall"
    LangString mallWelcomeText ${LANG_ENGLISH} "This wizard will install 50-Milliarden-Mall (${VERSION}) on your computer.$\r$\n$\r$\nSpend 50 billion Huebenthaler before the police arrive – featuring the 3D Mall, Crown-Cap Skilltree, 3-stage shop logistics, and offline desktop play.$\r$\n$\r$\nClick Next to continue."
  !endif
!macroend
