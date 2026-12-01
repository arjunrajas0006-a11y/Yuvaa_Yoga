import { Mail, Phone, MapPin, Facebook, Youtube, Instagram } from "lucide-react";

export function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-cols">
          <div className="footer-col">
            <h4>Get in touch</h4>
            <div className="footer-info">
              <p><MapPin size={16} /> Unit B, 2/F, Season Mansion<br />
                40-48 Tung On Street<br />
                Yau Ma Tei, Kowloon, Hong Kong</p>
            </div>
          </div>
          <div className="footer-col">
            <h4>Our Contacts</h4>
            <div className="footer-info">
              <p><Mail size={16} /> Email: yuvaa@yuvaayoga.com<br />
                <Phone size={16} /> Phone: +852 66285295<br />
                <Phone size={16} /> Fax: +852 28111503</p>
            </div>
          </div>
          <div className="footer-col">
            <h4>Quick Links</h4>
            <div className="footer-info">
              <ul className="quick-links">
                <li><a href="http://dayalssports.com/" target="_blank" rel="noopener noreferrer">Dayal Sports</a></li>
                <li><a href="http://www.dayalsportsacademy.com/" target="_blank" rel="noopener noreferrer">Dayal Sports Academy</a></li>
                <li><a href="http://internationalyogachampionships.com/" target="_blank" rel="noopener noreferrer">International Yoga Championships</a></li>
                <li><a href="http://www.sparrcinstitute.com/" target="_blank" rel="noopener noreferrer">Sparrc Institute</a></li>
                <li><a href="http://wsyf.org/" target="_blank" rel="noopener noreferrer">WSYF</a></li>
              </ul>
            </div>
          </div>
        </div>
        <div className="footer-bottom">
          <div className="footer-social">
            <a href="https://www.facebook.com/yuvaayoga/" target="_blank" rel="noopener noreferrer"><Facebook size={18} /></a>
            <a href="https://www.youtube.com/channel/UCPAQ8eegI06p79NOvmFTxHw" target="_blank" rel="noopener noreferrer"><Youtube size={18} /></a>
            <a href="#" target="_blank" rel="noopener noreferrer"><Instagram size={18} /></a>
          </div>
          <p>Copyright &copy; {year} Yuvaa Yoga All Rights Reserved.</p>
        </div>
      </div>
    </footer>
  );
}
