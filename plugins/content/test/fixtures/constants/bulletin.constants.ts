import { bulletinPage } from '../fixture-page';

export const BULLETIN_SITE = {
  dashboard: bulletinPage('Dashboard', '<h1>Dashboard</h1><p>Check the OB before your shift starts.</p>', 'Bulletins'),
  bulletins: bulletinPage(
    'Operation Bulletins',
    '<h1>Operation Bulletins</h1><p>Read every update carefully.</p>',
    'Bulletins',
  ),
  help: bulletinPage(
    'Help',
    '<h1>Help</h1><p>Each Operation Bulletin (OB) lists the changes for your team.</p>',
    'Bulletins',
  ),
};

export const CONSISTENT_BULLETIN_SITE = {
  dashboard: bulletinPage(
    'Dashboard',
    '<h1>Dashboard</h1><p>Check the Operation Bulletin (OB) before your shift starts. The OB changes daily.</p>',
    'Operation Bulletins',
  ),
  bulletins: bulletinPage(
    'Operation Bulletins',
    '<h1>Operation Bulletins</h1><p>Read every update carefully.</p>',
    'Operation Bulletins',
  ),
  help: bulletinPage(
    'Help',
    '<h1>Help</h1><p>Each Operation Bulletin lists the changes for your team.</p>',
    'Operation Bulletins',
  ),
};

export const SHORT_FORM_SITE = {
  home: '<h1>Home</h1><p>The safety notice is posted every Monday.</p>',
  updates: '<h1>Updates</h1><p>Read the notice before you start.</p><p>Each safety notice explains the risks.</p>',
};

export const SHORT_FORM_AFTER_FULL_SITE = {
  updates: '<h1>Updates</h1><p>Each safety notice explains the risks.</p><p>Read the notice before you start.</p>',
};

export const GLOSSARY_BULLETIN_SITE = {
  home: '<h1>Home</h1><p>The ops bulletin is out. Read the Operation bulletin today.</p>',
};
