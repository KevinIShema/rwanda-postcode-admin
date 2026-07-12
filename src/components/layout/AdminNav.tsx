const links = [
  ['Dashboard', '/dashboard'],
  ['Map', '/map'],
  ['Admin Areas', '/admin-areas'],
  ['Addresses', '/addresses'],
  ['Postcodes', '/postcodes'],
  ['Roads', '/roads'],
  ['Existing Postcode Audit', '/existing-postcode-audits'],
  ['Approvals', '/approvals'],
  ['Corrections', '/corrections'],
  ['Imports', '/imports'],
  ['Users', '/users'],
];

export function AdminNav() {
  return (
    <nav className="nav">
      <strong>Rwanda Postcode Admin</strong>
      {links.map(([label, href]) => (
        <a key={href} href={href}>{label}</a>
      ))}
    </nav>
  );
}
