"""
PDF utility module for handling PDF operations including validation, splitting, and renaming.
"""

from pathlib import Path
from PyPDF2 import PdfReader, PdfWriter
from typing import Tuple
from datetime import datetime
import tempfile


class PDFHandler:
    """Handles PDF operations for writeups"""
    
    @staticmethod
    def validate_pdf(pdf_path: str) -> Tuple[bool, str, int]:
        """
        Validate a PDF file.
        
        Returns:
            Tuple[bool, str, int]: (is_valid, error_message, page_count)
        """
        try:
            pdf_reader = PdfReader(pdf_path)
            page_count = len(pdf_reader.pages)
            
            # Check if PDF is valid and has at least 2 pages
            if page_count < 2:
                return False, f"PDF must have at least 2 pages. This PDF has {page_count} page(s).", page_count
            
            return True, "", page_count
        except Exception as e:
            return False, f"Failed to read PDF: {str(e)}", 0
    
    @staticmethod
    def split_pdf_two_pages(pdf_path: str, output_base_path: str) -> Tuple[bool, str, list]:
        """
        Split a PDF into multiple 2-page chunks.
        
        Args:
            pdf_path: Path to the input PDF
            output_base_path: Base path for output files (e.g., "/path/split_filename.pdf")
                             Will create split_filename_chunk_1.pdf, split_filename_chunk_2.pdf, etc.
            
        Returns:
            Tuple[bool, str, list]: (success, error_message, list_of_chunk_filenames)
        """
        try:
            pdf_reader = PdfReader(pdf_path)
            total_pages = len(pdf_reader.pages)
            
            print(f"[PDF Split] Input: {pdf_path}")
            print(f"[PDF Split] Total pages: {total_pages}")
            
            # Calculate number of chunks needed (2 pages per chunk)
            num_chunks = (total_pages + 1) // 2  # Ceiling division
            
            print(f"[PDF Split] Will create {num_chunks} chunks")
            
            # Get base filename without extension for naming chunks
            output_path_obj = Path(output_base_path)
            base_name = output_path_obj.stem  # e.g., "split_document"
            parent_dir = output_path_obj.parent
            suffix = output_path_obj.suffix  # e.g., ".pdf"
            
            print(f"[PDF Split] Output dir: {parent_dir}")
            print(f"[PDF Split] Base name: {base_name}")
            
            created_files = []
            
            # Create a chunk for each pair of pages
            for chunk_num in range(num_chunks):
                pdf_writer = PdfWriter()
                start_page = chunk_num * 2
                end_page = min(start_page + 2, total_pages)
                
                print(f"[PDF Split] Chunk {chunk_num + 1}: pages {start_page + 1}-{end_page}")
                
                # Add pages to this chunk
                for page_idx in range(start_page, end_page):
                    pdf_writer.add_page(pdf_reader.pages[page_idx])
                
                # Generate chunk filename
                chunk_filename = f"{base_name}_chunk_{chunk_num + 1}{suffix}"
                chunk_path = parent_dir / chunk_filename
                
                print(f"[PDF Split] Creating: {chunk_path}")
                
                # Write chunk to file
                with open(chunk_path, "wb") as output_file:
                    pdf_writer.write(output_file)
                
                created_files.append(chunk_filename)
                print(f"[PDF Split] ✓ Created: {chunk_filename}")
            
            print(f"[PDF Split] Completed! Created {len(created_files)} files: {created_files}")
            return True, "", created_files
        except Exception as e:
            print(f"[PDF Split] ERROR: {str(e)}")
            return False, f"Failed to split PDF: {str(e)}", []
    
    @staticmethod
    def generate_pdf_filename(
        youth_last_name: str,
        youth_first_name: str,
        incident_date: str,  # Format: "YYYY-MM-DD" or datetime object
        incident_time: str,  # Format: "HH:MM" (24-hour military time)
    ) -> str:
        """
        Generate a PDF filename following the format:
        Youth_LastName_FirstName_MMDDYYYY_HHMM.pdf
        
        Args:
            youth_last_name: Youth's last name
            youth_first_name: Youth's first name
            incident_date: Date in "YYYY-MM-DD" format or datetime object
            incident_time: Time in "HH:MM" format (24-hour)
            
        Returns:
            str: Generated filename
        """
        try:
            # Parse date if it's a string
            if isinstance(incident_date, str):
                date_obj = datetime.strptime(incident_date, "%Y-%m-%d")
            else:
                date_obj = incident_date
            
            # Format date as MMDDYYYY
            date_str = date_obj.strftime("%m%d%Y")
            
            # Ensure time is in HH:MM format and replace colon with no separator for filename
            if isinstance(incident_time, str):
                time_cleaned = incident_time.replace(":", "").replace(" ", "")[:4]
            else:
                time_cleaned = incident_time
            
            # Build filename: Youth_LastName_FirstName_MMDDYYYY_HHMM.pdf
            filename = f"Youth_{youth_last_name}_{youth_first_name}_{date_str}_{time_cleaned}.pdf"
            return filename
        except Exception as e:
            raise ValueError(f"Failed to generate PDF filename: {str(e)}")
    
    @staticmethod
    def rename_pdf(old_path: str, new_filename: str, target_dir: str) -> Tuple[bool, str, str]:
        """
        Rename and move a PDF file.
        
        Args:
            old_path: Current path to the PDF
            new_filename: New filename (without path)
            target_dir: Directory to store the renamed PDF
            
        Returns:
            Tuple[bool, str, str]: (success, error_message, new_path)
        """
        try:
            target_path = Path(target_dir) / new_filename
            Path(target_dir).mkdir(parents=True, exist_ok=True)
            
            # Move and rename the file
            Path(old_path).rename(target_path)
            
            return True, "", str(target_path)
        except Exception as e:
            return False, f"Failed to rename PDF: {str(e)}", ""
