export default function DashboardPage() {
  const cards = [
    ['Admin areas', 'Manage Rwanda hierarchy'],
    ['Addresses', 'Create, review, approve, and activate address records'],
    ['Postcodes', 'Generate and manage public postcodes'],
    ['Corrections', 'Review public correction requests'],
  ];

  return (
    <main className="container">
      <h1>Dashboard</h1>
      <div className="grid">
        {cards.map(([title, text]) => (
          <div className="card" key={title}>
            <h2>{title}</h2>
            <p>{text}</p>
          </div>
        ))}
      </div>
    </main>
  );
}
