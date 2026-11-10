export function Brand() {
  const handleLogoClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    // Check if already on home page
    if (window.location.pathname === '/') {
      // Smooth scroll to top if already on homepage
      window.scrollTo({
        top: 0,
        behavior: 'smooth'
      });
    } else {
      // Navigate to home
      window.location.href = '/';
    }
  };

  return (
    <a href="/" className="brand" aria-label="PrematchPredicts home" onClick={handleLogoClick}>
      <img 
        className="brand-mark" 
        src="/Logo.png" 
        alt="PrematchPredicts Logo" 
        width="240" 
        height="240" 
      />
    </a>
  );
}