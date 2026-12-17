import React from 'react';
import { Github, Linkedin, Youtube, Instagram, FileText } from 'lucide-react';
import { useSiteContent } from '../content/SiteContentContext';
import HalftoneWordmarkFooter from '@/components/ui/halftone-wordmark-footer';

const Footer: React.FC = () => {
  const { content } = useSiteContent();

  return (
    <HalftoneWordmarkFooter className="footer">
      <div className="container footer-content">
        <h2 className="footer-heading">Let’s create something.</h2>
        <p className="footer-sub">Open to full-time roles, freelance projects and collaborations in video editing and graphic design.</p>

        <a href="mailto:aliplfrh@gmail.com" className="footer-email">
          aliplfrh@gmail.com
        </a>

        <div className="footer-social">
          <a className="footer-action" href="https://wa.me/6285156930669" target="_blank" rel="noopener noreferrer">WhatsApp</a>
          <a className="footer-action" href="https://linkedin.com/in/aliplfrh" target="_blank" rel="noopener noreferrer">
            <Linkedin size={16} aria-hidden="true" /> LinkedIn
          </a>
          <a className="footer-action" href={content.resumeUrl} download target="_blank" rel="noopener noreferrer">
            <FileText size={16} aria-hidden="true" /> Download CV
          </a>
        </div>

        <div className="footer-meta">
          <span>&copy; {new Date().getFullYear()} Alief Lutfa'ul Ridho</span>
          <a href="https://github.com/aliplfrh" target="_blank" rel="noopener noreferrer" aria-label="GitHub profile">
            <Github size={20} />
          </a>
          <a href="https://youtube.com/@aliplfrh" target="_blank" rel="noopener noreferrer" aria-label="YouTube channel">
            <Youtube size={20} />
          </a>
          <a href="https://instagram.com/aliplfrh" target="_blank" rel="noopener noreferrer" aria-label="Instagram profile">
            <Instagram size={20} />
          </a>
        </div>
      </div>
    </HalftoneWordmarkFooter>
  );
};

export default Footer;
