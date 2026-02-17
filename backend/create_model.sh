#!/bin/bash

# FastAPI Model & Migration Helper Script
# Creates a new model and generates a migration for it

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

# Colors
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

echo -e "${BLUE}📦 FastAPI Model & Migration Creator${NC}\n"

# Get model name
read -p "Model name (singular, CamelCase, e.g., 'Document', 'UserProfile'): " MODEL_NAME
if [ -z "$MODEL_NAME" ]; then
    echo -e "${RED}❌ Model name cannot be empty${NC}"
    exit 1
fi

# Convert to table name (lowercase, underscored)
TABLE_NAME=$(echo "$MODEL_NAME" | sed 's/\([A-Z]\)/_\1/g' | sed 's/^_//' | tr '[:upper:]' '[:lower:]')

echo -e "\n${BLUE}Model Configuration:${NC}"
read -p "Table name (default: '${TABLE_NAME}'): " CUSTOM_TABLE
TABLE_NAME=${CUSTOM_TABLE:-$TABLE_NAME}

echo -e "\n${BLUE}Fields:${NC}"
echo "Enter fields one by one (format: field_name:type:nullable)"
echo "Types: String, Integer, Boolean, Text, DateTime, Float"
echo "Nullable: yes/no (default: yes)"
echo "Press enter with empty field name when done"
echo ""

FIELDS=()
while true; do
    read -p "Field (e.g., 'name:String:no' or 'description:Text:yes'): " FIELD_INPUT
    if [ -z "$FIELD_INPUT" ]; then
        break
    fi
    FIELDS+=("$FIELD_INPUT")
done

if [ ${#FIELDS[@]} -eq 0 ]; then
    echo -e "${RED}❌ At least one field is required${NC}"
    exit 1
fi

# Ask about relationships
read -p "Add Foreign Key relationships? (y/n): " ADD_FK
RELATIONSHIPS=()
if [[ "$ADD_FK" == "y" ]]; then
    echo "Enter relationships (format: field_name:ReferenceModel:ondelete)"
    echo "ondelete options: CASCADE, SET NULL, RESTRICT"
    echo "Press enter with empty field name when done"
    echo ""
    
    while true; do
        read -p "Relationship (e.g., 'user_id:User:CASCADE'): " REL_INPUT
        if [ -z "$REL_INPUT" ]; then
            break
        fi
        RELATIONSHIPS+=("$REL_INPUT")
    done
fi

echo -e "\n${YELLOW}📝 Summary:${NC}"
echo "  Model: $MODEL_NAME"
echo "  Table: $TABLE_NAME"
echo "  Fields: ${#FIELDS[@]}"
for field in "${FIELDS[@]}"; do
    echo "    - $field"
done
if [ ${#RELATIONSHIPS[@]} -gt 0 ]; then
    echo "  Relationships: ${#RELATIONSHIPS[@]}"
    for rel in "${RELATIONSHIPS[@]}"; do
        echo "    - $rel"
    done
fi
echo ""
read -p "Continue? (y/n): " CONFIRM
if [[ "$CONFIRM" != "y" ]]; then
    echo "Cancelled"
    exit 0
fi

# Check if models.py exists and where to add the model
MODELS_FILE="app/models.py"
if [ ! -f "$MODELS_FILE" ]; then
    echo -e "${RED}❌ models.py not found!${NC}"
    exit 1
fi

# Generate model code
echo -e "\n${BLUE}Generating model code...${NC}"

MODEL_CODE="

class ${MODEL_NAME}(Base):
    __tablename__ = \"${TABLE_NAME}\"
    
    id = Column(Integer, primary_key=True)"

# Add fields
for field in "${FIELDS[@]}"; do
    IFS=':' read -r field_name field_type nullable <<< "$field"
    nullable=${nullable:-yes}
    
    # Convert type
    case $field_type in
        String)
            col_type="String"
            ;;
        Integer)
            col_type="Integer"
            ;;
        Boolean)
            col_type="Boolean"
            ;;
        Text)
            col_type="Text"
            ;;
        DateTime)
            col_type="DateTime"
            ;;
        Float)
            col_type="Float"
            ;;
        *)
            col_type="String"
            ;;
    esac
    
    # Set nullable
    if [[ "$nullable" == "no" || "$nullable" == "n" ]]; then
        nullable_flag="nullable=False"
    else
        nullable_flag="nullable=True"
    fi
    
    MODEL_CODE="${MODEL_CODE}
    ${field_name} = Column(${col_type}, ${nullable_flag})"
done

# Add relationships
for rel in "${RELATIONSHIPS[@]}"; do
    IFS=':' read -r fk_field ref_model ondelete <<< "$rel"
    ondelete=${ondelete:-SET NULL}
    
    # Determine table name from model name
    ref_table=$(echo "$ref_model" | sed 's/\([A-Z]\)/_\1/g' | sed 's/^_//' | tr '[:upper:]' '[:lower:]')
    
    MODEL_CODE="${MODEL_CODE}
    ${fk_field} = Column(Integer, ForeignKey(\"${ref_table}.id\", ondelete=\"${ondelete}\"), nullable=True)"
done

# Add timestamps
MODEL_CODE="${MODEL_CODE}
    date_created = Column(DateTime, default=datetime.utcnow)
    date_modified = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)"

# TODO: Add relationship definitions here if needed

echo -e "${YELLOW}Generated model code:${NC}"
echo "$MODEL_CODE"
echo ""

read -p "Add this model to models.py? (y/n): " ADD_MODEL
if [[ "$ADD_MODEL" == "y" ]]; then
    echo "$MODEL_CODE" >> "$MODELS_FILE"
    echo -e "${GREEN}✓${NC} Added model to app/models.py"
else
    echo -e "${YELLOW}Model code not added. You can manually add it to models.py${NC}"
fi

# Generate migration
echo -e "\n${BLUE}Generating migration...${NC}"
read -p "Migration description (default: 'add_${TABLE_NAME}_table'): " MIGRATION_DESC
MIGRATION_DESC=${MIGRATION_DESC:-"add_${TABLE_NAME}_table"}

source venv/bin/activate
alembic revision --autogenerate -m "$MIGRATION_DESC"

echo -e "\n${GREEN}✅ Model and migration created!${NC}"
echo -e "\n${YELLOW}Next steps:${NC}"
echo "1. Review the generated migration in alembic/versions/"
echo "2. Apply the migration: ./migrate.sh upgrade"
echo "3. Create schemas in app/schemas/ for this model"
echo "4. Create routes in app/routes/ for this model (use ./create_endpoint.sh)"
