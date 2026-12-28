Unicode true
!include MUI2.nsh
!include Sections.nsh

Name "Canvasea"
OutFile "${OUT}"
RequestExecutionLevel user
InstallDir "$LOCALAPPDATA\Canvasea"
ShowInstDetails show

!define MUI_ICON "${STAGE}\Canvasea.ico"
!define MUI_UNICON "${STAGE}\Canvasea.ico"
!define MUI_COMPONENTSPAGE_SMALLDESC
!define MUI_COMPONENTSPAGE_TEXT_TOP "Canvasea adds its canvas to an official Firefox, in its own folder. Your existing Firefox is not touched."
!define MUI_FINISHPAGE_RUN
!define MUI_FINISHPAGE_RUN_TEXT "Open Canvasea"
!define MUI_FINISHPAGE_RUN_FUNCTION Launch

!insertmacro MUI_PAGE_COMPONENTS
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "English"

!define UNINSTALL "Software\Microsoft\Windows\CurrentVersion\Uninstall\Canvasea"

Var Channel
Var ProfileDir
Var Picked

Section "Latest Firefox (recommended)" LATEST
SectionEnd

Section /o "Firefox ESR (fewer changes)" ESR
SectionEnd

Section "-install"
  StrCpy $Channel "latest"
  StrCpy $ProfileDir "$INSTDIR\Profile"
  ${If} ${SectionIsSelected} ${ESR}
    StrCpy $Channel "esr"
    StrCpy $ProfileDir "$INSTDIR\Profile-esr"
  ${EndIf}
  InitPluginsDir
  SetOutPath "$PLUGINSDIR\payload"
  File /r "${STAGE}\*"
  nsExec::ExecToLog 'powershell -NoProfile -ExecutionPolicy Bypass -File "$PLUGINSDIR\payload\install.ps1" -Channel $Channel -Dest "$INSTDIR"'
  Pop $0
  ${If} $0 != 0
    MessageBox MB_ICONSTOP "Setup could not finish. See the details in the setup window."
    Abort
  ${EndIf}
  SetOutPath "$INSTDIR\firefox"
  CreateShortcut "$SMPROGRAMS\Canvasea.lnk" "$INSTDIR\firefox\firefox.exe" '-profile "$ProfileDir"' "$INSTDIR\Canvasea.ico"
  CreateShortcut "$DESKTOP\Canvasea.lnk" "$INSTDIR\firefox\firefox.exe" '-profile "$ProfileDir"' "$INSTDIR\Canvasea.ico"
  WriteUninstaller "$INSTDIR\Uninstall.exe"
  WriteRegStr HKCU "${UNINSTALL}" "DisplayName" "Canvasea"
  WriteRegStr HKCU "${UNINSTALL}" "DisplayVersion" "${VERSION}"
  WriteRegStr HKCU "${UNINSTALL}" "DisplayIcon" "$INSTDIR\Canvasea.ico"
  WriteRegStr HKCU "${UNINSTALL}" "UninstallString" '"$INSTDIR\Uninstall.exe"'
SectionEnd

Function .onInit
  StrCpy $Picked ${LATEST}
FunctionEnd

Function .onSelChange
  !insertmacro StartRadioButtons $Picked
    !insertmacro RadioButton ${LATEST}
    !insertmacro RadioButton ${ESR}
  !insertmacro EndRadioButtons
FunctionEnd

Function Launch
  Exec '"$INSTDIR\firefox\firefox.exe" -profile "$ProfileDir"'
FunctionEnd

Section "Uninstall"
  Delete "$SMPROGRAMS\Canvasea.lnk"
  Delete "$DESKTOP\Canvasea.lnk"
  RMDir /r "$INSTDIR\firefox"
  Delete "$INSTDIR\Canvasea.ico"
  Delete "$INSTDIR\channel"
  MessageBox MB_YESNO|MB_DEFBUTTON2 "Also delete your Canvasea bookmarks, history and passwords?" /SD IDNO IDNO keep
  RMDir /r "$INSTDIR\Profile"
  RMDir /r "$INSTDIR\Profile-esr"
  keep:
  Delete "$INSTDIR\Uninstall.exe"
  RMDir "$INSTDIR"
  DeleteRegKey HKCU "${UNINSTALL}"
SectionEnd
