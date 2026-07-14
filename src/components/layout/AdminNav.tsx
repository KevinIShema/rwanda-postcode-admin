const links = [
  ['Dashboard', '/dashboard'],
  ['Map', '/map'],
  ['Admin Areas', '/admin-areas'],
  ['Addresses', '/addresses'],
  ['Address Quality', '/address-quality'],
  ['Address Review Tasks', '/address-review-tasks'],
  ['Postcodes', '/postcodes'],
  ['Roads', '/roads'],
  ['Public Places', '/public-places'],
  ['Special Postcode Requests', '/special-postcode-requests'],
  ['Rural Clusters', '/rural-clusters'],
  ['Official Sources', '/official-data/sources'],
  ['Import Runs', '/official-data/import-runs'],
  ['Data Conflicts', '/official-data/conflicts'],
  ['Pilot Areas', '/pilot-areas'],
  ['Existing Postcode Audit', '/existing-postcode-audits'],
  ['Generation Rules', '/postcode-generation/rules'],
  ['Pilot Generation', '/postcode-generation/pilot'],
  ['Postcode Candidates', '/postcode-generation/candidates'],
  ['Approvals', '/approvals'],
  ['Corrections', '/corrections'],
  ['Imports', '/imports'],
  ['Users', '/users'],
];

type AdminNavProps = {
  onLogout?: () => void;
};

export function AdminNav({ onLogout }: AdminNavProps) {
  return (
    <nav className="nav">
      <strong>Rwanda Postcode Admin</strong>
      {links.map(([label, href]) =>
        label === 'Generation Rules' ? (
          <span className="nav-group" key="postcode-generation">
            <span>Postcode Generation</span>
            <a href={href}>{label}</a>
          </span>
        ) : href.startsWith('/postcode-generation/') ? (
          <a className="nav-subitem" key={href} href={href}>
            {label}
          </a>
        ) : (
          <a key={href} href={href}>
            {label}
          </a>
        ),
      )}
      <button className="nav-button" type="button" onClick={onLogout}>
        Logout
      </button>
    </nav>
  );
}
